import { GLOBAL_MODULE_METADATA } from '@nestjs/common/constants';

import { env } from '@quest-app/shared-env';

describe('ApiConfigModule', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.resetModules();
  });

  it('keeps global config wiring around ConfigModule.forRoot', () => {
    jest.isolateModules(() => {
      const { ConfigModule } = require('@nestjs/config') as typeof import('@nestjs/config');
      const forRootSpy = jest.spyOn(ConfigModule, 'forRoot');
      const { ApiConfigModule } = require('./api-config.module') as typeof import('./api-config.module');

      expect(Reflect.getMetadata(GLOBAL_MODULE_METADATA, ApiConfigModule)).toBe(true);
      expect(forRootSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          isGlobal: true,
          cache: true,
          load: [expect.any(Function)]
        })
      );

      const options = forRootSpy.mock.calls[0]?.[0] as
        | { load?: Array<() => unknown> }
        | undefined;
      const load = options?.load?.[0];

      expect(load?.()).toEqual(env);
    });
  });
});
