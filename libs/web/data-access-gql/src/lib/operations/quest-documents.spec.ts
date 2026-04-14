import { print } from 'graphql';

import {
  AnswerCreateDocument,
  AnswerDeleteDocument,
  AnswerDocument,
  AnswersDocument,
  AnswerUpdateDocument,
  QuestCreateDocument,
  QuestDeleteDocument,
  QuestDocument,
  QuestForPassDocument,
  QuestImportDocument,
  QuestImportPreviewDocument,
  QuestPassDocument,
  QuestPassStatusDocument,
  QuestUpdateDocument,
  QuestionCreateDocument,
  QuestionDeleteDocument,
  QuestionDocument,
  QuestionsDocument,
  QuestionUpdateDocument,
  QuestsDocument,
} from '../generated/graphql';

function expectPrintedDocument(
  document: Parameters<typeof print>[0],
  expectedParts: string[],
): void {
  const printed = print(document);

  for (const part of expectedParts) {
    expect(printed).toContain(part);
  }
}

describe('quest GraphQL documents', () => {
  it('keeps answer admin document contracts stable', () => {
    for (const document of [AnswerCreateDocument, AnswerUpdateDocument, AnswerDocument, AnswersDocument]) {
      expectPrintedDocument(document, [
        'fragment AnswerAdminFields on Answer',
        'id',
        'questionId',
        'text',
        'isCorrect',
      ]);
    }

    expectPrintedDocument(AnswerDeleteDocument, [
      'mutation AnswerDelete',
      'answerDelete(id: $id)',
      'id',
      'questionId',
    ]);
  });

  it('keeps question admin document contracts stable', () => {
    for (const document of [QuestionCreateDocument, QuestionUpdateDocument, QuestionDocument, QuestionsDocument]) {
      expectPrintedDocument(document, [
        'fragment QuestionAdminFields on Question',
        'id',
        'questId',
        'order',
        'text',
      ]);
    }

    expectPrintedDocument(QuestionDeleteDocument, [
      'mutation QuestionDelete',
      'questionDelete(id: $id)',
      'id',
      'questId',
    ]);
  });

  it('keeps quest list/detail mutation contracts stable', () => {
    for (const document of [QuestCreateDocument, QuestUpdateDocument]) {
      expectPrintedDocument(document, [
        'title',
        'description',
        'createdAt',
        'isDraft',
      ]);
    }

    expectPrintedDocument(QuestDeleteDocument, [
      'mutation QuestDelete',
      'questDelete(id: $id)',
      'id',
    ]);

    expectPrintedDocument(QuestDocument, [
      'query Quest',
      'quest(id: $id)',
      'author',
      'userName',
      'email',
      '_count',
      'questions',
    ]);

    expectPrintedDocument(QuestsDocument, [
      'query Quests',
      'questsPage(args: $args)',
      'items',
      'totalCount',
      'author',
      'userName',
      '_count',
      'questions',
    ]);
  });

  it('keeps quest pass and import contracts stable', () => {
    expectPrintedDocument(QuestForPassDocument, [
      'query QuestForPass',
      'questForPass(id: $id)',
      'questions',
      'multiCorrect',
      'answers',
      'questionId',
      'text',
    ]);

    expectPrintedDocument(QuestPassStatusDocument, [
      'query QuestPassStatus',
      'questPassStatus(id: $id)',
      'questId',
      'canStart',
      'status',
      'persistedOnComplete',
      'existingResultId',
    ]);

    expectPrintedDocument(QuestPassDocument, [
      'mutation QuestPass',
      'questPass(input: $input)',
      'persisted',
      'questResultId',
      'score',
      'total',
    ]);

    expectPrintedDocument(QuestImportPreviewDocument, [
      'mutation QuestImportPreview',
      'questImportPreview(input: $input)',
      'valid',
      'errors',
      'warnings',
      'preview',
      'questionsCount',
      'correctAnswersCount',
    ]);

    expectPrintedDocument(QuestImportDocument, [
      'mutation QuestImport',
      'questImport(input: $input)',
      'importedCount',
      'quests',
      'title',
      'description',
      'createdAt',
      'isDraft',
    ]);
  });
});
