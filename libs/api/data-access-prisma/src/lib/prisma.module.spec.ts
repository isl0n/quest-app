import { MODULE_METADATA } from '@nestjs/common/constants';

import { PrismaModule } from './prisma.module';
import { PrismaService } from './prisma.service';
import { PRISMA } from './prisma.token';

describe('PrismaModule', () => {
  it('keeps PrismaService and the PRISMA alias wired through module metadata', () => {
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      PrismaModule
    ) as Array<{ provide?: unknown; useExisting?: unknown } | unknown>;
    const exportsMetadata = Reflect.getMetadata(
      MODULE_METADATA.EXPORTS,
      PrismaModule
    ) as unknown[];

    expect(providers).toEqual(
      expect.arrayContaining([
        PrismaService,
        expect.objectContaining({
          provide: PRISMA,
          useExisting: PrismaService
        })
      ])
    );
    expect(exportsMetadata).toEqual([PrismaService, PRISMA]);
  });
});
