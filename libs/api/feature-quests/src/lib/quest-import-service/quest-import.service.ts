import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { PRISMA, PrismaService } from '@quest-app/api-data-access-prisma';
import { Role } from '@quest-app/api-data-access-prisma/gql';
import { Prisma } from '@quest-app/api-data-access-prisma/prisma';
import type { RequestUser } from '@quest-app/api-util-authz';
import { z } from 'zod';
import {
  QuestImportInputDto,
  QuestImportIssueDto,
  QuestImportPreviewPayloadDto,
} from '../dto/quest-import.dto';

const questImportAnswerSchema = z.object({
  text: z.string(),
  isCorrect: z.boolean(),
});

const questImportQuestionSchema = z.object({
  text: z.string(),
  answers: z.array(questImportAnswerSchema),
});

const questImportQuestSchema = z.object({
  title: z.string(),
  description: z.string().optional().default(''),
  questions: z.array(questImportQuestionSchema),
});

const questImportPackageSchema = z.object({
  version: z.literal(1),
  quests: z.array(questImportQuestSchema),
});

type ParsedQuestImportPackage = z.infer<typeof questImportPackageSchema>;

type NormalizedQuestImportAnswer = {
  text: string;
  isCorrect: boolean;
};

type NormalizedQuestImportQuestion = {
  text: string;
  answers: NormalizedQuestImportAnswer[];
};

type NormalizedQuestImportQuest = {
  title: string;
  description: string;
  questions: NormalizedQuestImportQuestion[];
};

type NormalizedQuestImportPackage = {
  version: 1;
  quests: NormalizedQuestImportQuest[];
};

export const QUEST_IMPORT_MAX_CONTENT_BYTES = 1024 * 1024;
export const QUEST_IMPORT_MAX_QUESTS_PER_FILE = 50;

export type ImportedQuestRow = {
  id: string;
  title: string;
  description: string;
  authorId: string;
  createdAt: Date;
  isDraft: boolean;
  author?: {
    id: string;
    email: string;
    userName: string;
    role: Role;
  } | null;
  _count?: {
    questions?: number;
    results?: number;
    resultArchive?: number;
  } | null;
};

export type QuestImportExecutionResult = {
  importedCount: number;
  quests: ImportedQuestRow[];
};

@Injectable()
export class QuestImportService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  async preview(
    input: QuestImportInputDto,
  ): Promise<QuestImportPreviewPayloadDto> {
    const validation = await this.validateImportContent(input.content);

    return {
      valid: validation.errors.length === 0,
      questsCount: validation.questsCount,
      questionsCount: validation.questionsCount,
      answersCount: validation.answersCount,
      errors: validation.errors,
      warnings: validation.warnings,
      preview: validation.preview,
    };
  }

  async import(
    input: QuestImportInputDto,
    user: RequestUser,
    include: Prisma.QuestInclude,
  ): Promise<QuestImportExecutionResult> {
    const validation = await this.validateImportContent(input.content);

    if (validation.errors.length > 0 || !validation.packageData) {
      throw new BadRequestException({
        message: 'Quest import validation failed',
        errors: validation.errors,
      });
    }

    const packageData = validation.packageData;

    try {
      const quests = await this.prisma.$transaction(async (tx) => {
        const created: ImportedQuestRow[] = [];

        for (const quest of packageData.quests) {
          const createdQuest = await tx.quest.create({
            data: {
              title: quest.title,
              description: quest.description,
              isDraft: true,
              authorId: user.id,
              questions: {
                create: quest.questions.map((question, index) => ({
                  text: question.text,
                  order: index + 1,
                  answers: {
                    create: question.answers.map((answer) => ({
                      text: answer.text,
                      isCorrect: answer.isCorrect,
                    })),
                  },
                })),
              },
            },
            include,
          });

          created.push(createdQuest as ImportedQuestRow);
        }

        return created;
      });

      return {
        importedCount: quests.length,
        quests,
      };
    } catch (error) {
      this.rethrowQuestTitleConflict(error);
      throw error;
    }
  }

  private async validateImportContent(content: string): Promise<{
    packageData: NormalizedQuestImportPackage | null;
    questsCount: number;
    questionsCount: number;
    answersCount: number;
    errors: QuestImportIssueDto[];
    warnings: QuestImportIssueDto[];
    preview: QuestImportPreviewPayloadDto['preview'];
  }> {
    const payloadSizeError = this.validatePayloadSize(content);

    if (payloadSizeError) {
      return {
        packageData: null,
        questsCount: 0,
        questionsCount: 0,
        answersCount: 0,
        errors: [payloadSizeError],
        warnings: [],
        preview: [],
      };
    }

    const jsonParseResult = this.parseJson(content);

    if (jsonParseResult.success === false) {
      return {
        packageData: null,
        questsCount: 0,
        questionsCount: 0,
        answersCount: 0,
        errors: [jsonParseResult.error],
        warnings: [],
        preview: [],
      };
    }

    const schemaResult = questImportPackageSchema.safeParse(jsonParseResult.data);

    if (!schemaResult.success) {
      return {
        packageData: null,
        questsCount: 0,
        questionsCount: 0,
        answersCount: 0,
        errors: schemaResult.error.issues.map((issue) => ({
          code: 'INVALID_IMPORT_SCHEMA',
          message: issue.message,
          path: toZodIssuePath(issue.path),
        })),
        warnings: [],
        preview: [],
      };
    }

    const normalizedPackage = this.normalizePackage(schemaResult.data);
    const preview = this.buildPreview(normalizedPackage);
    const errors = await this.collectDomainErrors(normalizedPackage);

    return {
      packageData: normalizedPackage,
      questsCount: preview.questsCount,
      questionsCount: preview.questionsCount,
      answersCount: preview.answersCount,
      errors,
      warnings: [],
      preview: preview.preview,
    };
  }

  private validatePayloadSize(content: string): QuestImportIssueDto | null {
    if (Buffer.byteLength(content, 'utf8') <= QUEST_IMPORT_MAX_CONTENT_BYTES) {
      return null;
    }

    return {
      code: 'IMPORT_CONTENT_TOO_LARGE',
      message: `Import payload exceeds ${formatBytes(QUEST_IMPORT_MAX_CONTENT_BYTES)}.`,
      path: '$',
    };
  }

  private parseJson(content: string):
    | { success: true; data: unknown }
    | { success: false; error: QuestImportIssueDto } {
    try {
      return {
        success: true,
        data: JSON.parse(content),
      };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'INVALID_JSON',
          message:
            error instanceof Error ? error.message : 'Failed to parse JSON',
          path: '$',
        },
      };
    }
  }

  private normalizePackage(
    packageData: ParsedQuestImportPackage,
  ): NormalizedQuestImportPackage {
    return {
      version: 1,
      quests: packageData.quests.map((quest) => ({
        title: normalizeText(quest.title),
        description: normalizeText(quest.description ?? ''),
        questions: quest.questions.map((question) => ({
          text: normalizeText(question.text),
          answers: question.answers.map((answer) => ({
            text: normalizeText(answer.text),
            isCorrect: answer.isCorrect,
          })),
        })),
      })),
    };
  }

  private buildPreview(packageData: NormalizedQuestImportPackage): {
    questsCount: number;
    questionsCount: number;
    answersCount: number;
    preview: QuestImportPreviewPayloadDto['preview'];
  } {
    let questionsCount = 0;
    let answersCount = 0;

    const preview = packageData.quests.map((quest) => {
      let questAnswersCount = 0;
      let correctAnswersCount = 0;

      const questions = quest.questions.map((question) => {
        const questionCorrectAnswersCount = question.answers.filter(
          (answer) => answer.isCorrect,
        ).length;

        questionsCount += 1;
        answersCount += question.answers.length;
        questAnswersCount += question.answers.length;
        correctAnswersCount += questionCorrectAnswersCount;

        return {
          text: question.text,
          answersCount: question.answers.length,
          correctAnswersCount: questionCorrectAnswersCount,
        };
      });

      return {
        title: quest.title,
        description: quest.description,
        questionsCount: quest.questions.length,
        answersCount: questAnswersCount,
        correctAnswersCount,
        questions,
      };
    });

    return {
      questsCount: packageData.quests.length,
      questionsCount,
      answersCount,
      preview,
    };
  }

  private async collectDomainErrors(
    packageData: NormalizedQuestImportPackage,
  ): Promise<QuestImportIssueDto[]> {
    const errors: QuestImportIssueDto[] = [];
    const questTitleIndexes = new Map<string, number[]>();

    if (packageData.quests.length > QUEST_IMPORT_MAX_QUESTS_PER_FILE) {
      errors.push({
        code: 'TOO_MANY_QUESTS_IN_FILE',
        message: `Import file must contain no more than ${QUEST_IMPORT_MAX_QUESTS_PER_FILE} quests.`,
        path: toIssuePath(['quests']),
      });
    }

    packageData.quests.forEach((quest, questIndex) => {
      if (!quest.title) {
        errors.push({
          code: 'EMPTY_QUEST_TITLE',
          message: 'Quest title must not be empty',
          path: toIssuePath(['quests', questIndex, 'title']),
        });
      }

      const titleKey = normalizeKey(quest.title);
      const titleIndexes = questTitleIndexes.get(titleKey) ?? [];
      titleIndexes.push(questIndex);
      questTitleIndexes.set(titleKey, titleIndexes);

      quest.questions.forEach((question, questionIndex) => {
        if (!question.text) {
          errors.push({
            code: 'EMPTY_QUESTION_TEXT',
            message: 'Question text must not be empty',
            path: toIssuePath(['quests', questIndex, 'questions', questionIndex, 'text']),
          });
        }

        if (question.answers.length < 2) {
          errors.push({
            code: 'QUESTION_NEEDS_MORE_ANSWERS',
            message: 'Question must contain at least 2 answers',
            path: toIssuePath(['quests', questIndex, 'questions', questionIndex, 'answers']),
          });
        }

        const correctAnswersCount = question.answers.filter(
          (answer) => answer.isCorrect,
        ).length;

        if (correctAnswersCount === 0) {
          errors.push({
            code: 'QUESTION_NEEDS_CORRECT_ANSWER',
            message: 'Question must contain at least 1 correct answer',
            path: toIssuePath(['quests', questIndex, 'questions', questionIndex, 'answers']),
          });
        }

        const answerTextIndexes = new Map<string, number[]>();

        question.answers.forEach((answer, answerIndex) => {
          if (!answer.text) {
            errors.push({
              code: 'EMPTY_ANSWER_TEXT',
              message: 'Answer text must not be empty',
              path: toIssuePath([
                'quests',
                questIndex,
                'questions',
                questionIndex,
                'answers',
                answerIndex,
                'text',
              ]),
            });
          }

          const answerKey = normalizeKey(answer.text);
          const answerIndexes = answerTextIndexes.get(answerKey) ?? [];
          answerIndexes.push(answerIndex);
          answerTextIndexes.set(answerKey, answerIndexes);
        });

        for (const answerIndexes of answerTextIndexes.values()) {
          if (answerIndexes.length < 2) {
            continue;
          }

          answerIndexes.forEach((answerIndex) => {
            errors.push({
              code: 'DUPLICATE_ANSWER_TEXT_IN_QUESTION',
              message:
                'Answer texts must be unique inside the same question (case-insensitive)',
              path: toIssuePath([
                'quests',
                questIndex,
                'questions',
                questionIndex,
                'answers',
                answerIndex,
                'text',
              ]),
            });
          });
        }
      });
    });

    for (const titleIndexes of questTitleIndexes.values()) {
      if (titleIndexes.length < 2) {
        continue;
      }

      titleIndexes.forEach((questIndex) => {
        errors.push({
          code: 'DUPLICATE_QUEST_TITLE_IN_FILE',
          message: 'Quest title must be unique inside the import file',
          path: toIssuePath(['quests', questIndex, 'title']),
        });
      });
    }

    const uniqueTitles = Array.from(questTitleIndexes.keys()).filter(Boolean);

    if (uniqueTitles.length > 0) {
      const existingQuests = await this.prisma.quest.findMany({
        where: {
          OR: uniqueTitles.map((title) => ({
            title: {
              equals: title,
              mode: Prisma.QueryMode.insensitive,
            },
          })),
        },
        select: {
          title: true,
        },
      });

      const existingTitleKeys = new Set(
        existingQuests.map((quest) => normalizeKey(quest.title)),
      );

      for (const [titleKey, titleIndexes] of questTitleIndexes.entries()) {
        if (!existingTitleKeys.has(titleKey)) {
          continue;
        }

        titleIndexes.forEach((questIndex) => {
          errors.push({
            code: 'QUEST_TITLE_ALREADY_EXISTS',
            message: 'Quest title already exists',
            path: toIssuePath(['quests', questIndex, 'title']),
          });
        });
      }
    }

    return errors;
  }

  private rethrowQuestTitleConflict(error: unknown): never | void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('Quest title already exists');
    }
  }
}


function formatBytes(sizeInBytes: number): string {
  if (sizeInBytes < 1024) {
    return `${sizeInBytes} B`;
  }

  if (sizeInBytes < 1024 * 1024) {
    return `${(sizeInBytes / 1024).toFixed(1)} KiB`;
  }

  return `${(sizeInBytes / (1024 * 1024)).toFixed(2)} MiB`;
}

function normalizeText(value: string): string {
  return value.trim();
}

function normalizeKey(value: string): string {
  return normalizeText(value).toLocaleLowerCase();
}

function toZodIssuePath(path: readonly PropertyKey[]): string {
  return toIssuePath(
    path.filter(
      (segment): segment is string | number =>
        typeof segment === 'string' || typeof segment === 'number',
    ),
  );
}

function toIssuePath(path: Array<string | number>): string;
function toIssuePath(path: readonly (string | number)[]): string;
function toIssuePath(path: Array<string | number> | readonly (string | number)[]): string {
  if (path.length === 0) {
    return '$';
  }

  let result = '$';

  for (const segment of path) {
    if (typeof segment === 'number') {
      result += `[${segment}]`;
      continue;
    }

    result += `.${segment}`;
  }

  return result;
}
