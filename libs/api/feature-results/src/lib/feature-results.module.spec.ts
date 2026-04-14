import { MODULE_METADATA } from '@nestjs/common/constants';

import { PrismaModule } from '@quest-app/api-data-access-prisma';

import { FeatureResultsModule } from './feature-results.module';
import { QuestResultResolver } from './quest-result-resolver/quest-result.resolver';

describe('FeatureResultsModule', () => {
  it('keeps prisma import and quest result resolver wiring', () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      FeatureResultsModule
    ) as unknown[];
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      FeatureResultsModule
    ) as unknown[];

    expect(imports).toEqual([PrismaModule]);
    expect(providers).toEqual([QuestResultResolver]);
  });
});
