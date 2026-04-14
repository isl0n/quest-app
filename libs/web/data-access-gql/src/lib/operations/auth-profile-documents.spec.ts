import { print } from 'graphql';

import {
  ChangeMyPasswordDocument,
  LoginDocument,
  MeDocument,
  MyQuestTotalResultsDocument,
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

describe('auth/profile GraphQL documents', () => {
  it('keeps the login mutation contract stable', () => {
    expectPrintedDocument(LoginDocument, [
      'mutation Login',
      'login(input: $input)',
      'accessToken',
    ]);
  });

  it('keeps the change-my-password mutation contract stable', () => {
    expectPrintedDocument(ChangeMyPasswordDocument, [
      'mutation ChangeMyPassword',
      'changeMyPassword(input: $input)',
    ]);
  });

  it('keeps the me query contract stable', () => {
    expectPrintedDocument(MeDocument, [
      'query Me',
      'me',
      'id',
      'email',
      'userName',
      'role',
    ]);
  });

  it('keeps the profile results query contract stable', () => {
    expectPrintedDocument(MyQuestTotalResultsDocument, [
      'query MyQuestTotalResults',
      'myQuestTotalResults(args: $args)',
      'completedAt',
      'score',
      'questId',
      'quest',
      'title',
    ]);
  });
});
