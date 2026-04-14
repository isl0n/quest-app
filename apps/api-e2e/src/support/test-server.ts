import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import axios from 'axios';

import { env } from '@quest-app/shared-env';

import { AppModule } from '../../../api/src/app/app.module';

const DEFAULT_HOST = '127.0.0.1';

type ApiE2eGlobalState = typeof globalThis & {
  __API_E2E_APP__?: INestApplication;
  __API_E2E_BASE_URL__?: string;
};

function getGlobalState(): ApiE2eGlobalState {
  return globalThis as ApiE2eGlobalState;
}

export async function startApiE2eServer(): Promise<string> {
  const globalState = getGlobalState();

  if (globalState.__API_E2E_APP__ && globalState.__API_E2E_BASE_URL__) {
    axios.defaults.baseURL = globalState.__API_E2E_BASE_URL__;
    return globalState.__API_E2E_BASE_URL__;
  }

  const app = await NestFactory.create(AppModule, {
    logger: false,
  });

  app.setGlobalPrefix(env.API_PREFIX);
  await app.listen(0, DEFAULT_HOST);

  const address = app.getHttpServer().address();
  if (!address || typeof address === 'string') {
    throw new Error('API e2e server did not expose a numeric TCP port.');
  }

  const baseUrl = `http://${DEFAULT_HOST}:${address.port}`;

  globalState.__API_E2E_APP__ = app;
  globalState.__API_E2E_BASE_URL__ = baseUrl;
  axios.defaults.baseURL = baseUrl;

  return baseUrl;
}

export async function stopApiE2eServer(): Promise<void> {
  const globalState = getGlobalState();

  if (globalState.__API_E2E_APP__) {
    await globalState.__API_E2E_APP__.close();
  }

  delete globalState.__API_E2E_APP__;
  delete globalState.__API_E2E_BASE_URL__;
  delete axios.defaults.baseURL;
}
