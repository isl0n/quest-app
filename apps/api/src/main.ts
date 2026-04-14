/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { env } from '@quest-app/shared-env';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix(env.API_PREFIX);

  const port = env.API_PORT;
  await app.listen(port);

  Logger.log(`🚀 API: http://localhost:${port}/${env.API_PREFIX}`);
  Logger.log(`🧠 GraphQL: http://localhost:${port}/${env.API_PREFIX}/graphql`);
}

bootstrap();
