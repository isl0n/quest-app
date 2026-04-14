import { Module } from '@nestjs/common';
import { PrismaModule } from '@quest-app/api-data-access-prisma';
import { AnswerResolver } from './answer-resolver/answer.resolver';
import { QuestImportService } from './quest-import-service/quest-import.service';
import { QuestService } from './quest-service/quest.service';
import { QuestResolver } from './quest-resolver/quest.resolver';
import { QuestionCountLoader } from './question-resolver/question-count.loader';
import { QuestionResolver } from './question-resolver/question.resolver';
import { QuestionOrderService } from './question-service/question-order.service';

@Module({
  imports: [PrismaModule],
  providers: [
    QuestResolver,
    QuestionResolver,
    QuestionCountLoader,
    QuestionOrderService,
    AnswerResolver,
    QuestService,
    QuestImportService,
  ],
})
export class FeatureQuestsModule {}
