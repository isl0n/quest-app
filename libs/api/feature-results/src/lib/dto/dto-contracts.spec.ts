import { QuestResultArchiveCreateInput } from './quest-result-archive-create.input';
import { QuestResultArchivePageDto } from './quest-result-archive-page.dto';
import { QuestResultPageDto } from './quest-result-page.dto';
import {
  MyQuestResultArchivesArgsDto,
  MyQuestResultsArgsDto,
  MyQuestTotalResultsArgsDto,
  QuestResultArchiveOrderByInputDto,
  QuestResultArchiveFilterInputDto,
  QuestResultArchiveListArgsDto,
  QuestResultOrderByInputDto,
  QuestResultFilterInputDto,
  QuestResultListArgsDto
} from './quest-result.dto';

describe('feature-results dto contracts', () => {
  it('keeps representative result dto field types stable', () => {
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestResultArchiveCreateInput.prototype,
        'questResultId'
      )
    ).toBe(String);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestResultArchiveCreateInput.prototype,
        'reason'
      )
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', QuestResultPageDto.prototype, 'totalCount')
    ).toBe(Number);
    expect(
      Reflect.getMetadata('design:type', QuestResultPageDto.prototype, 'items')
    ).toBe(Array);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestResultArchivePageDto.prototype,
        'items'
      )
    ).toBe(Array);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestResultArchivePageDto.prototype,
        'totalCount'
      )
    ).toBe(Number);
    expect(
      Reflect.getMetadata('design:type', QuestResultFilterInputDto.prototype, 'userId')
    ).toBe(String);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestResultFilterInputDto.prototype,
        'scoreMin'
      )
    ).toBe(Number);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestResultArchiveFilterInputDto.prototype,
        'reasonContains'
      )
    ).toBe(String);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestResultArchiveFilterInputDto.prototype,
        'questTitleContains'
      )
    ).toBe(String);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestResultArchiveFilterInputDto.prototype,
        'archivedByUserNameContains'
      )
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', QuestResultListArgsDto.prototype, 'orderBy')
    ).toBe(Array);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestResultArchiveListArgsDto.prototype,
        'orderBy'
      )
    ).toBe(Array);
    expect(
      Reflect.getMetadata(
        'design:type',
        QuestResultArchiveListArgsDto.prototype,
        'filter'
      )
    ).toBe(QuestResultArchiveFilterInputDto);
    expect(
      Reflect.getMetadata('design:type', MyQuestResultsArgsDto.prototype, 'questId')
    ).toBe(String);
    expect(
      Reflect.getMetadata(
        'design:type',
        MyQuestResultArchivesArgsDto.prototype,
        'take'
      )
    ).toBe(Number);
    expect(
      Reflect.getMetadata(
        'design:type',
        MyQuestTotalResultsArgsDto.prototype,
        'take'
      )
    ).toBe(Number);
  });

  it('keeps result dto default ordering contracts stable', () => {
    const activeOrderBy = new QuestResultOrderByInputDto();
    const archiveOrderBy = new QuestResultArchiveOrderByInputDto();

    expect(activeOrderBy.direction).toBe('desc');
    expect(archiveOrderBy.direction).toBe('desc');
  });
});
