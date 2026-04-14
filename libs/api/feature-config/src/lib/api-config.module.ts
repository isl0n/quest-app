import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { env } from '@quest-app/shared-env';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,

      // Мы уже валидировали через Zod (env), поэтому просто отдаём объект
      load: [() => env],

      // Опционально: кэшировать, чтобы не пересчитывать
      cache: true,
    }),
  ],
})
export class ApiConfigModule {}
