import { MODULE_METADATA } from '@nestjs/common/constants';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { PrismaModule } from '@quest-app/api-data-access-prisma';

import { AuthResolver } from './auth-resolver/auth.resolver';
import { AuthService } from './auth-resolver/auth.service';
import { FeatureAuthModule } from './feature-auth.module';
import { JwtStrategy } from './strategies/jwt.strategy';

describe('FeatureAuthModule', () => {
  it('keeps the expected auth module wiring', () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      FeatureAuthModule
    ) as Array<{ module?: unknown } | unknown>;
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      FeatureAuthModule
    ) as unknown[];
    const exportsMetadata = Reflect.getMetadata(
      MODULE_METADATA.EXPORTS,
      FeatureAuthModule
    ) as unknown[];

    expect(imports).toContain(PrismaModule);
    expect(imports).toContain(PassportModule);
    expect(imports.some((entry) => (entry as { module?: unknown }).module === JwtModule)).toBe(
      true
    );
    expect(providers).toEqual(
      expect.arrayContaining([AuthService, JwtStrategy, AuthResolver])
    );
    expect(exportsMetadata).toEqual([AuthService]);
  });
});
