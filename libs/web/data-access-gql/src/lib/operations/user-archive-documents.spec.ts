import { print } from 'graphql';

import {
  AdminCreateUserDocument,
  AdminResetPasswordDocument,
  AdminUpdateUserDocument,
  QuestResultArchivesDocument,
  UserDocument,
  UsersDocument,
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

describe('user/archive GraphQL documents', () => {
  it('keeps admin user mutation contracts stable', () => {
    for (const document of [AdminCreateUserDocument, AdminUpdateUserDocument]) {
      expectPrintedDocument(document, [
        'id',
        'userName',
        'email',
        'role',
      ]);
    }

    expectPrintedDocument(AdminResetPasswordDocument, [
      'mutation AdminResetPassword',
      'adminResetPassword(input: $input)',
    ]);
  });

  it('keeps user read contracts stable', () => {
    expectPrintedDocument(UserDocument, [
      'query User',
      'user(id: $id)',
      'id',
      'userName',
      'email',
      'role',
      '_count',
      'results',
      'archivedResults',
      'authoredQuests',
    ]);

    expectPrintedDocument(UsersDocument, [
      'query Users',
      'usersPage(args: $args)',
      'items',
      'totalCount',
      'userName',
      'email',
      'role',
    ]);
  });

  it('keeps archive list contracts stable', () => {
    expectPrintedDocument(QuestResultArchivesDocument, [
      'fragment QuestResultArchiveListItem on QuestResultArchive',
      'query QuestResultArchives',
      'questResultArchivesPage(args: $args)',
      'score',
      'completedAt',
      'archivedAt',
      'reason',
      'user',
      'quest',
      'archivedBy',
      'totalCount',
    ]);
  });
});
