import {
  AnswerCreateInputDto,
  AnswerFilterInputDto,
  AnswerListArgs,
  AnswerOrderByInputDto,
  AnswerUpdateInputDto
} from './answer-crud.dto';
import {
  PassQuestAnswerInput,
  PassQuestInput,
  PassQuestPayload
} from './pass-quest.input';
import {
  QuestCreateInputPublic,
  QuestFilterInputPublic,
  QuestListArgsPublic,
  QuestOrderByInputPublic,
  QuestOrderField,
  QuestUpdateInputPublic
} from './quest-crud.dto';
import {
  QuestImportInputDto,
  QuestImportIssueDto,
  QuestImportPayloadDto,
  QuestImportPreviewPayloadDto,
  QuestImportPreviewQuestDto,
  QuestImportPreviewQuestionDto
} from './quest-import.dto';
import {
  QuestForPassAnswerDto,
  QuestForPassDto,
  QuestForPassQuestionDto
} from './quest-for-pass.dto';
import { QuestPageDto } from './quest-page.dto';
import {
  QuestPassAvailabilityStatus,
  QuestPassStatusDto
} from './quest-pass-status.dto';
import {
  QuestionCreateInputDto,
  QuestionFilterInputDto,
  QuestionListArgs,
  QuestionOrderByInputDto,
  QuestionUpdateInputDto
} from './question-crud.dto';

describe('feature-quests dto contracts', () => {
  it('keeps representative graphql dto field types stable', () => {
    expect(
      Reflect.getMetadata('design:type', QuestCreateInputPublic.prototype, 'title')
    ).toBe(String);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestCreateInputPublic.prototype,
        'description'
      )
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', QuestUpdateInputPublic.prototype, 'isDraft')
    ).toBe(Boolean);
    expect(
      Reflect.getMetadata('design:type', QuestFilterInputPublic.prototype, 'authorId')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', QuestListArgsPublic.prototype, 'take')
    ).toBe(Number);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestOrderByInputPublic.prototype,
        'direction'
      )
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', QuestionCreateInputDto.prototype, 'order')
    ).toBe(Number);
    expect(
      Reflect.getMetadata('design:type', QuestionFilterInputDto.prototype, 'questId')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', QuestionListArgs.prototype, 'orderBy')
    ).toBe(Array);
    expect(
      Reflect.getMetadata('design:type', QuestionUpdateInputDto.prototype, 'order')
    ).toBe(Number);
    expect(
      Reflect.getMetadata('design:type', AnswerCreateInputDto.prototype, 'questionId')
    ).toBe(String);
    expect(
      Reflect.getMetadata(
        'design:type',
        AnswerFilterInputDto.prototype,
        'questionIdIn'
      )
    ).toBe(Array);
    expect(
      Reflect.getMetadata('design:type', AnswerListArgs.prototype, 'orderBy')
    ).toBe(Array);
    expect(
      Reflect.getMetadata('design:type', AnswerUpdateInputDto.prototype, 'isCorrect')
    ).toBe(Boolean);
    expect(
      Reflect.getMetadata('design:type', PassQuestAnswerInput.prototype, 'questionId')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', PassQuestAnswerInput.prototype, 'answerId')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', PassQuestInput.prototype, 'answers')
    ).toBe(Array);
    expect(
      Reflect.getMetadata('design:type', PassQuestPayload.prototype, 'questResultId')
    ).toBe(Object);
    expect(
      Reflect.getMetadata('design:type', PassQuestPayload.prototype, 'persisted')
    ).toBe(Boolean);
    expect(
      Reflect.getMetadata('design:type', QuestImportInputDto.prototype, 'content')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', QuestImportIssueDto.prototype, 'path')
    ).toBe(String);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestImportPreviewQuestionDto.prototype,
        'correctAnswersCount'
      )
    ).toBe(Number);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestImportPreviewQuestDto.prototype,
        'questions'
      )
    ).toBe(Array);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestImportPreviewPayloadDto.prototype,
        'preview'
      )
    ).toBe(Array);
    expect(
      Reflect.getMetadata('design:type', QuestImportPayloadDto.prototype, 'quests')
    ).toBe(Array);
    expect(
      Reflect.getMetadata('design:type', QuestPageDto.prototype, 'totalCount')
    ).toBe(Number);
    expect(
      Reflect.getMetadata('design:type', QuestForPassDto.prototype, 'questions')
    ).toBe(Array);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestForPassQuestionDto.prototype,
        'multiCorrect'
      )
    ).toBe(Boolean);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestForPassQuestionDto.prototype,
        'answers'
      )
    ).toBe(Array);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestForPassAnswerDto.prototype,
        'questionId'
      )
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', QuestPassStatusDto.prototype, 'status')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', QuestPassStatusDto.prototype, 'existingResultId')
    ).toBe(Object);
  });

  it('keeps quest dto enum and default contracts stable', () => {
    const questOrderBy = new QuestOrderByInputPublic();
    const questionOrderBy = new QuestionOrderByInputDto();
    const answerOrderBy = new AnswerOrderByInputDto();

    questOrderBy.field = QuestOrderField.CreatedAt;

    expect(questOrderBy.direction).toBe('asc');
    expect(questionOrderBy.direction).toBe('asc');
    expect(answerOrderBy.direction).toBe('asc');
    expect(QuestOrderField.Title).toBe('Title');
    expect(QuestPassAvailabilityStatus.DRAFT_ADMIN_PREVIEW).toBe(
      'DRAFT_ADMIN_PREVIEW'
    );
  });
});
