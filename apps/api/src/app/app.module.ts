import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ThrottlerModule } from '@nestjs/throttler';

import { PrismaModule } from '@quest-app/api-data-access-prisma';
import { FeatureAuthModule } from '@quest-app/api-feature-auth';
import { ApiConfigModule } from '@quest-app/api-feature-config';
import { FeatureQuestsModule } from '@quest-app/api-feature-quests';
import { FeatureResultsModule } from '@quest-app/api-feature-results';
import { FeatureUsersModule } from '@quest-app/api-feature-users';
import { env } from '@quest-app/shared-env';

import { HealthController } from './health.controller';

@Module({
  imports: [
    ApiConfigModule,
    PrismaModule,

    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      sortSchema: true,
      path: `/${env.API_PREFIX}/graphql`,
      context: ({ req, res }) => ({ req, res }),
      playground: false,
      csrfPrevention: true,

      // PROD: отключаем introspection и landing page (IDE)
      // DEV: включаем Apollo Sandbox/Explorer landing page
      introspection: env.NODE_ENV !== 'production',
      plugins:
        env.NODE_ENV !== 'production'
          ? [ApolloServerPluginLandingPageLocalDefault({ embed: true })]
          : []
    }),

    ThrottlerModule.forRoot([
      {
        ttl: env.AUTH_RATE_LIMIT_TTL,
        limit: env.AUTH_RATE_LIMIT_GLOBAL
      }
    ]),

    FeatureAuthModule,
    FeatureQuestsModule,
    FeatureResultsModule,
    FeatureUsersModule
  ],
  controllers: [HealthController]
})
export class AppModule {}
