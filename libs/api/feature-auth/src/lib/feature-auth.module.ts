import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import type { Algorithm } from 'jsonwebtoken';
import type { StringValue } from 'ms';

import { PrismaModule } from '@quest-app/api-data-access-prisma';
import { env } from '@quest-app/shared-env';

import { AuthResolver } from './auth-resolver/auth.resolver';
import { AuthService } from './auth-resolver/auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    PrismaModule,
    PassportModule,
    JwtModule.register({
      secret: env.JWT_SECRET,
      signOptions: {
        algorithm: env.JWT_ALGORITHM as Algorithm,
        issuer: env.JWT_ISSUER,
        expiresIn: env.JWT_EXPIRESIN as StringValue
      }
    })
  ],
  providers: [AuthService, JwtStrategy, AuthResolver],
  exports: [AuthService]
})
export class FeatureAuthModule {}
