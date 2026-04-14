import { MODULE_METADATA } from '@nestjs/common/constants';

import { PrismaModule } from '@quest-app/api-data-access-prisma';

import { FeatureUsersModule } from './feature-users.module';
import { UserCountLoader } from './user-resolver/user-count.loader';
import { UserResolver } from './user-resolver/user.resolver';
import { UserService } from './user-service/user.service';

describe('FeatureUsersModule', () => {
  it('keeps prisma import and user providers wired together', () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      FeatureUsersModule
    ) as unknown[];
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      FeatureUsersModule
    ) as unknown[];

    expect(imports).toEqual([PrismaModule]);
    expect(providers).toEqual(
      expect.arrayContaining([UserService, UserCountLoader, UserResolver])
    );
  });
});
