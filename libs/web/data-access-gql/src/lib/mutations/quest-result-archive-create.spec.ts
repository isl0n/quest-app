import { print } from 'graphql';

import { QUEST_RESULT_ARCHIVE_CREATE_MUTATION } from './quest-result-archive-create';

describe('QUEST_RESULT_ARCHIVE_CREATE_MUTATION', () => {
  it('keeps the stable archive mutation contract', () => {
    const printed = print(QUEST_RESULT_ARCHIVE_CREATE_MUTATION);

    expect(printed).toContain('mutation QuestResultArchiveCreate');
    expect(printed).toContain('questResultArchiveCreate(input: $input)');
    expect(printed).toContain('id');
    expect(printed).toContain('archivedAt');
    expect(printed).toContain('reason');
  });
});
