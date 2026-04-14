import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PRISMA, PrismaService } from '@quest-app/api-data-access-prisma';
import type { RequestUser } from '@quest-app/api-util-authz';
import { PassQuestInput, PassQuestPayload } from '../dto/pass-quest.input';
import { QuestForPassDto } from '../dto/quest-for-pass.dto';
import {
  QuestPassAvailabilityStatus,
  QuestPassStatusDto,
} from '../dto/quest-pass-status.dto';

type QuestPassAccessContext = {
  questId: string;
  isDraft: boolean;
  canStart: boolean;
  status: QuestPassAvailabilityStatus;
  persistedOnComplete: boolean;
  existingResultId: string | null;
};

@Injectable()
export class QuestService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  async questForPass(id: string, user: RequestUser): Promise<QuestForPassDto> {
    const quest = await this.prisma.quest.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        isDraft: true,
        questions: {
          orderBy: { order: 'asc' },
          select: {
            id: true,
            questId: true,
            text: true,
            order: true,
            answers: {
              orderBy: { text: 'asc' },
              select: {
                id: true,
                questionId: true,
                text: true,
                isCorrect: true,
              },
            },
          },
        },
      },
    });

    this.assertQuestPassVisible(quest, user);

    return {
      id: quest.id,
      title: quest.title,
      description: quest.description,
      questions: quest.questions.map((q) => {
        const correctCount = q.answers.reduce(
          (acc, a) => acc + (a.isCorrect ? 1 : 0),
          0,
        );

        return {
          id: q.id,
          questId: q.questId,
          text: q.text,
          order: q.order,
          multiCorrect: correctCount > 1,
          answers: q.answers.map((a) => ({
            id: a.id,
            questionId: a.questionId,
            text: a.text,
          })),
        };
      }),
    };
  }

  async questPassStatus(
    id: string,
    user: RequestUser,
  ): Promise<QuestPassStatusDto> {
    const access = await this.getQuestPassAccessContext(id, user);

    return {
      questId: access.questId,
      canStart: access.canStart,
      status: access.status,
      persistedOnComplete: access.persistedOnComplete,
      existingResultId: access.existingResultId,
    };
  }

  async passQuest(
    input: PassQuestInput,
    user: RequestUser,
  ): Promise<PassQuestPayload> {
    const access = await this.getQuestPassAccessContext(input.questId, user);

    if (!access.canStart) {
      throw new BadRequestException('Quest already completed');
    }

    const shouldPersist = access.persistedOnComplete;

    const questions = await this.prisma.question.findMany({
      where: { questId: input.questId },
      select: {
        id: true,
        answers: { select: { id: true, isCorrect: true } },
      },
    });

    const total = questions.length;
    const allowedQuestionIds = new Set(questions.map((q) => q.id));

    const userSelectedByQuestion = new Map<string, Set<string>>();
    for (const answer of input.answers) {
      if (!allowedQuestionIds.has(answer.questionId)) continue;

      const selected =
        userSelectedByQuestion.get(answer.questionId) ?? new Set<string>();
      selected.add(answer.answerId);
      userSelectedByQuestion.set(answer.questionId, selected);
    }

    let score = 0;
    for (const question of questions) {
      const correct = new Set(
        question.answers.filter((x) => x.isCorrect).map((x) => x.id),
      );
      const selected =
        userSelectedByQuestion.get(question.id) ?? new Set<string>();

      if (setsEqual(selected, correct)) score += 1;
    }

    if (!shouldPersist) {
      return {
        questResultId: null,
        persisted: false,
        score,
        total,
      };
    }

    const created = await this.prisma.questResult.create({
      data: {
        userId: user.id,
        questId: input.questId,
        score,
        completedAt: new Date(),
      },
      select: { id: true, score: true },
    });

    return {
      questResultId: created.id,
      persisted: true,
      score: created.score,
      total,
    };
  }

  private assertQuestPassVisible<T extends { id: string; isDraft: boolean }>(
    quest: T | null,
    user: RequestUser,
  ): asserts quest is T {
    if (!quest) throw new NotFoundException('Quest not found');

    // Draft quests are not available for USER pass flow.
    // We return NOT_FOUND to avoid leaking draft quest existence.
    if (quest.isDraft && user.role !== 'ADMIN') {
      throw new NotFoundException('Quest not found');
    }
  }

  private async getQuestPassAccessContext(
    questId: string,
    user: RequestUser,
  ): Promise<QuestPassAccessContext> {
    const quest = await this.prisma.quest.findUnique({
      where: { id: questId },
      select: { id: true, isDraft: true },
    });

    this.assertQuestPassVisible(quest, user);

    if (quest.isDraft) {
      return {
        questId: quest.id,
        canStart: true,
        isDraft: true,
        status: QuestPassAvailabilityStatus.DRAFT_ADMIN_PREVIEW,
        persistedOnComplete: false,
        existingResultId: null,
      };
    }

    const existing = await this.prisma.questResult.findUnique({
      where: {
        userId_questId: {
          userId: user.id,
          questId: quest.id,
        },
      },
      select: { id: true },
    });

    if (existing) {
      return {
        questId: quest.id,
        canStart: false,
        isDraft: false,
        status: QuestPassAvailabilityStatus.ALREADY_COMPLETED,
        persistedOnComplete: true,
        existingResultId: existing.id,
      };
    }

    return {
      questId: quest.id,
      canStart: true,
      isDraft: false,
      status: QuestPassAvailabilityStatus.AVAILABLE,
      persistedOnComplete: true,
      existingResultId: null,
    };
  }
}

function setsEqual(a: Set<string>, b: Set<string>) {
  if (a.size !== b.size) return false;
  for (const value of a) if (!b.has(value)) return false;
  return true;
}
