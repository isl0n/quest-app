import { Module } from '@nestjs/common';
import { PrismaModule } from '@quest-app/api-data-access-prisma';
import { QuestResultResolver } from './quest-result-resolver/quest-result.resolver';

@Module({
  imports: [PrismaModule],
  providers: [QuestResultResolver],
})
export class FeatureResultsModule {}
