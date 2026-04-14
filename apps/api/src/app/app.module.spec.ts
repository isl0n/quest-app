import { MODULE_METADATA } from '@nestjs/common/constants';

import { PrismaModule } from '@quest-app/api-data-access-prisma';
import { FeatureAuthModule } from '@quest-app/api-feature-auth';
import { ApiConfigModule } from '@quest-app/api-feature-config';
import { FeatureQuestsModule } from '@quest-app/api-feature-quests';
import { FeatureResultsModule } from '@quest-app/api-feature-results';
import { FeatureUsersModule } from '@quest-app/api-feature-users';
import { env } from '@quest-app/shared-env';

describe('AppModule', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.resetModules();
  });

  it('keeps graphql, throttling, and feature-module root wiring stable', () => {
    jest.isolateModules(() => {
      const { GraphQLModule } = require('@nestjs/graphql') as typeof import('@nestjs/graphql');
      const { ThrottlerModule } = require('@nestjs/throttler') as typeof import('@nestjs/throttler');
      const graphForRootSpy = jest.spyOn(GraphQLModule, 'forRoot');
      const throttlerForRootSpy = jest.spyOn(ThrottlerModule, 'forRoot');

      const { AppModule } = require('./app.module') as typeof import('./app.module');
      const { HealthController } = require('./health.controller') as typeof import('./health.controller');

      const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, AppModule) as Array<
        { module?: unknown } | unknown
      >;
      const controllers = Reflect.getMetadata(
        MODULE_METADATA.CONTROLLERS,
        AppModule
      ) as unknown[];
      const importNames = imports.map((entry) => {
        if (typeof entry === 'function') {
          return entry.name;
        }

        if (
          typeof entry === 'object' &&
          entry !== null &&
          'module' in entry &&
          typeof entry.module === 'function'
        ) {
          return entry.module.name;
        }

        return undefined;
      });

      expect(importNames).toEqual(
        expect.arrayContaining([
          ApiConfigModule.name,
          PrismaModule.name,
          FeatureAuthModule.name,
          FeatureQuestsModule.name,
          FeatureResultsModule.name,
          FeatureUsersModule.name,
          GraphQLModule.name,
          ThrottlerModule.name
        ])
      );
      expect(controllers).toEqual([HealthController]);

      expect(graphForRootSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          autoSchemaFile: true,
          sortSchema: true,
          path: `/${env.API_PREFIX}/graphql`,
          playground: false,
          csrfPrevention: true,
          introspection: env.NODE_ENV !== 'production',
          context: expect.any(Function)
        })
      );

      const graphQlOptions = graphForRootSpy.mock.calls[0]?.[0] as
        | { context?: (input: { req: unknown; res: unknown }) => unknown }
        | undefined;

      expect(graphQlOptions?.context?.({ req: 'REQ', res: 'RES' })).toEqual({
        req: 'REQ',
        res: 'RES'
      });

      expect(throttlerForRootSpy).toHaveBeenCalledWith([
        {
          ttl: env.AUTH_RATE_LIMIT_TTL,
          limit: env.AUTH_RATE_LIMIT_GLOBAL
        }
      ]);
    });
  });
});
