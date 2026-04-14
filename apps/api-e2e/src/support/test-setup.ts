import axios from 'axios';

import { startApiE2eServer, stopApiE2eServer } from './test-server';

beforeAll(async () => {
  await startApiE2eServer();
});

afterAll(async () => {
  await stopApiE2eServer();
});

afterEach(() => {
  axios.defaults.headers.common.Authorization = undefined;
});
