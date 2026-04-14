import { MODULE_METADATA } from '@nestjs/common/constants';

import { PrismaModule } from '@quest-app/api-data-access-prisma';

import { AnswerResolver } from './answer-resolver/answer.resolver';
import { FeatureQuestsModule } from './feature-quests.module';
import { QuestImportService } from './quest-import-service/quest-import.service';
import { QuestResolver } from './quest-resolver/quest.resolver';
import { QuestService } from './quest-service/quest.service';
import { QuestionCountLoader } from './question-resolver/question-count.loader';
import { QuestionResolver } from './question-resolver/question.resolver';
import { QuestionOrderService } from './question-service/question-order.service';

describe('FeatureQuestsModule', () => {
  it('keeps prisma import and quest providers wired together', () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      FeatureQuestsModule
    ) as unknown[];
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      FeatureQuestsModule
    ) as unknown[];

    expect(imports).toEqual([PrismaModule]);
    expect(providers).toEqual(
      expect.arrayContaining([
        QuestResolver,
        QuestionResolver,
        QuestionCountLoader,
        QuestionOrderService,
        AnswerResolver,
        QuestService,
        QuestImportService
      ])
    );
  });
});
