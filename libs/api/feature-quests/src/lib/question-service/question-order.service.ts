import {
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PRISMA, PrismaService } from '@quest-app/api-data-access-prisma';
import { Question } from '@quest-app/api-data-access-prisma/gql';
import { Prisma } from '@quest-app/api-data-access-prisma/prisma';
import {
  QuestionCreateInputDto,
  QuestionUpdateInputDto,
} from '../dto/question-crud.dto';

type QuestionRow = Pick<Question, 'id' | 'questId' | 'text' | 'order'>;
type QuestionTransaction = Prisma.TransactionClient;

@Injectable()
export class QuestionOrderService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  async createQuestion(input: QuestionCreateInputDto): Promise<Question> {
    return this.prisma.$transaction(
      async (tx) => {
        await this.ensureQuestExists(tx, input.questId);

        const maxOrder = await this.getMaxOrder(tx, input.questId);
        const targetOrder = this.normalizeCreateOrder(input.order, maxOrder);
        const temporaryOffset = this.getTemporaryOffset(maxOrder);

        if (targetOrder <= maxOrder) {
          await this.shiftRangeWithTemporaryOffset(
            tx,
            input.questId,
            targetOrder,
            maxOrder,
            temporaryOffset,
            -(temporaryOffset - 1),
          );
        }

        return tx.question.create({
          data: {
            text: input.text,
            order: targetOrder,
            quest: { connect: { id: input.questId } },
          },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }

  async updateQuestion(
    id: string,
    input: QuestionUpdateInputDto,
  ): Promise<Question> {
    return this.prisma.$transaction(
      async (tx) => {
        const currentQuestion = await this.getQuestionOrThrow(tx, id);
        const nextText =
          typeof input.text === 'string' ? input.text : currentQuestion.text;

        if (typeof input.order !== 'number') {
          return tx.question.update({
            where: { id },
            data: {
              text: nextText,
            },
          });
        }

        const maxOrder = await this.getMaxOrder(tx, currentQuestion.questId);
        const targetOrder = this.normalizeUpdateOrder(input.order, maxOrder);

        if (targetOrder === currentQuestion.order) {
          return tx.question.update({
            where: { id },
            data: {
              text: nextText,
              order: targetOrder,
            },
          });
        }

        const temporaryOffset = this.getTemporaryOffset(maxOrder);
        await this.moveQuestionToTemporaryOrder(
          tx,
          currentQuestion.id,
          currentQuestion.order + temporaryOffset,
        );

        if (targetOrder < currentQuestion.order) {
          await this.shiftRangeWithTemporaryOffset(
            tx,
            currentQuestion.questId,
            targetOrder,
            currentQuestion.order - 1,
            temporaryOffset,
            -(temporaryOffset - 1),
          );
        } else {
          await this.shiftRangeWithTemporaryOffset(
            tx,
            currentQuestion.questId,
            currentQuestion.order + 1,
            targetOrder,
            temporaryOffset,
            -(temporaryOffset + 1),
          );
        }

        return tx.question.update({
          where: { id },
          data: {
            text: nextText,
            order: targetOrder,
          },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }

  async deleteQuestion(id: string): Promise<Question> {
    return this.prisma.$transaction(
      async (tx) => {
        const currentQuestion = await this.getQuestionOrThrow(tx, id);
        const maxOrder = await this.getMaxOrder(tx, currentQuestion.questId);

        const deletedQuestion = await tx.question.delete({
          where: { id },
        });

        if (currentQuestion.order < maxOrder) {
          const temporaryOffset = this.getTemporaryOffset(maxOrder);
          await this.shiftRangeWithTemporaryOffset(
            tx,
            currentQuestion.questId,
            currentQuestion.order + 1,
            maxOrder,
            temporaryOffset,
            -(temporaryOffset + 1),
          );
        }

        return deletedQuestion;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }

  private async ensureQuestExists(
    tx: QuestionTransaction,
    questId: string,
  ): Promise<void> {
    const quest = await tx.quest.findUnique({
      where: { id: questId },
      select: { id: true },
    });

    if (!quest) {
      throw new NotFoundException('Quest not found');
    }
  }

  private async getQuestionOrThrow(
    tx: QuestionTransaction,
    id: string,
  ): Promise<QuestionRow> {
    const question = await tx.question.findUnique({
      where: { id },
      select: {
        id: true,
        questId: true,
        text: true,
        order: true,
      },
    });

    if (!question) {
      throw new NotFoundException('Question not found');
    }

    return question;
  }

  private async getMaxOrder(
    tx: QuestionTransaction,
    questId: string,
  ): Promise<number> {
    const lastQuestion = await tx.question.findFirst({
      where: { questId },
      orderBy: { order: 'desc' },
      select: { order: true },
    });

    return lastQuestion?.order ?? 0;
  }

  private normalizeCreateOrder(requestedOrder: number, maxOrder: number): number {
    if (requestedOrder < 1) {
      return 1;
    }

    return Math.min(requestedOrder, maxOrder + 1);
  }

  private normalizeUpdateOrder(requestedOrder: number, maxOrder: number): number {
    if (requestedOrder < 1) {
      return 1;
    }

    return Math.min(requestedOrder, maxOrder);
  }

  private getTemporaryOffset(maxOrder: number): number {
    return Math.max(maxOrder + 1, 1);
  }

  private async moveQuestionToTemporaryOrder(
    tx: QuestionTransaction,
    questionId: string,
    temporaryOrder: number,
  ): Promise<void> {
    await tx.question.update({
      where: { id: questionId },
      data: { order: temporaryOrder },
    });
  }

  private async shiftRangeWithTemporaryOffset(
    tx: QuestionTransaction,
    questId: string,
    fromOrder: number,
    toOrder: number,
    temporaryOffset: number,
    finalDelta: number,
  ): Promise<void> {
    if (fromOrder > toOrder) {
      return;
    }

    await tx.$executeRaw(
      Prisma.sql`
        UPDATE "questions"
        SET "order" = "order" + ${temporaryOffset}
        WHERE "questId" = ${questId}
          AND "order" >= ${fromOrder}
          AND "order" <= ${toOrder}
      `,
    );

    await tx.$executeRaw(
      Prisma.sql`
        UPDATE "questions"
        SET "order" = "order" + ${finalDelta}
        WHERE "questId" = ${questId}
          AND "order" >= ${fromOrder + temporaryOffset}
          AND "order" <= ${toOrder + temporaryOffset}
      `,
    );
  }
}
