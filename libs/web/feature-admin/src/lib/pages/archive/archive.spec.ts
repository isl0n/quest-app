import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import {
  QuestResultArchiveOrderField,
  SortOrder
} from '@quest-app/web-data-access-gql';

import { ArchiveStore } from '../../data-access/archive.store';
import { Archive } from './archive';

interface ArchiveComponentApi {
  controlsExpanded: WritableSignal<boolean>;
  sortingValue(): string;
  hasCustomAppliedControls(): boolean;
  highlightActiveControlsLabel(): string;
  summaryItems(): Array<{
    key:
      | 'userNameContains'
      | 'questTitleContains'
      | 'archivedByUserNameContains'
      | 'reason'
      | 'sorting';
    label: string;
    value: string;
  }>;
  onUserNameInput(event: Event): void;
  onQuestTitleInput(event: Event): void;
  onArchivedByUserNameInput(event: Event): void;
  onReasonInput(event: Event): void;
  onFilterKeydown(event: KeyboardEvent): void;
  onSortingChange(event: Event): void;
  onControlsExpandedChange(nextExpanded: boolean): Promise<void>;
  applyView(): void;
  refresh(): void;
  resetView(): void;
  onPageChange(event: { pageIndex: number; pageSize: number }): void;
  archivedByLabel(item: {
    archivedBy: { userName: string } | null;
  }): string;
  reasonLabel(item: {
    reason: string | null;
  }): string;
}

describe('Archive', () => {
  let storeMock: {
    isDirty: WritableSignal<boolean>;
    isLoading: WritableSignal<boolean>;
    hasError: WritableSignal<boolean>;
    isEmpty: WritableSignal<boolean>;
    totalCount: WritableSignal<number>;
    errorMessage: WritableSignal<string | null>;
    items: WritableSignal<unknown[]>;
    view: WritableSignal<{
      userNameContains: string;
      questTitleContains: string;
      archivedByUserNameContains: string;
      reasonContains: string;
      orderField: QuestResultArchiveOrderField;
      orderDirection: SortOrder;
    }>;
    effectiveAppliedView: WritableSignal<{
      pageIndex: number;
      pageSize: number;
      userNameContains: string;
      questTitleContains: string;
      archivedByUserNameContains: string;
      reasonContains: string;
      orderField: QuestResultArchiveOrderField;
      orderDirection: SortOrder;
    }>;
    load: ReturnType<typeof vi.fn>;
    refresh: ReturnType<typeof vi.fn>;
    applyView: ReturnType<typeof vi.fn>;
    resetView: ReturnType<typeof vi.fn>;
    setUserNameFilter: ReturnType<typeof vi.fn>;
    setQuestTitleFilter: ReturnType<typeof vi.fn>;
    setArchivedByUserNameFilter: ReturnType<typeof vi.fn>;
    setReasonFilter: ReturnType<typeof vi.fn>;
    setSorting: ReturnType<typeof vi.fn>;
    setPageSize: ReturnType<typeof vi.fn>;
    setPageIndex: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    storeMock = {
      isDirty: signal(false),
      isLoading: signal(false),
      hasError: signal(false),
      isEmpty: signal(false),
      totalCount: signal(0),
      errorMessage: signal(null),
      items: signal([]),
      view: signal({
        userNameContains: '',
        questTitleContains: '',
        archivedByUserNameContains: '',
        reasonContains: '',
        orderField: QuestResultArchiveOrderField.ArchivedAt,
        orderDirection: SortOrder.Desc
      }),
      effectiveAppliedView: signal({
        pageIndex: 0,
        pageSize: 5,
        userNameContains: '',
        questTitleContains: '',
        archivedByUserNameContains: '',
        reasonContains: '',
        orderField: QuestResultArchiveOrderField.ArchivedAt,
        orderDirection: SortOrder.Desc
      }),
      load: vi.fn().mockResolvedValue(undefined),
      refresh: vi.fn().mockResolvedValue(undefined),
      applyView: vi.fn().mockResolvedValue(undefined),
      resetView: vi.fn().mockResolvedValue(undefined),
      setUserNameFilter: vi.fn(),
      setQuestTitleFilter: vi.fn(),
      setArchivedByUserNameFilter: vi.fn(),
      setReasonFilter: vi.fn(),
      setSorting: vi.fn(),
      setPageSize: vi.fn().mockResolvedValue(undefined),
      setPageIndex: vi.fn().mockResolvedValue(undefined)
    };

    await TestBed.configureTestingModule({
      imports: [Archive],
      providers: [
        provideRouter([]),
        { provide: ArchiveStore, useValue: storeMock }
      ]
    }).compileComponents();
  });

  it('loads archive entries on construction and maps filter/sorting actions to the store', () => {
    const fixture = TestBed.createComponent(Archive);
    const component = fixture.componentInstance as unknown as ArchiveComponentApi;
    const preventDefault = vi.fn();

    component.onUserNameInput({
      target: { value: 'roman' }
    } as unknown as Event);
    component.onQuestTitleInput({
      target: { value: 'Космос' }
    } as unknown as Event);
    component.onArchivedByUserNameInput({
      target: { value: 'alice' }
    } as unknown as Event);
    component.onReasonInput({
      target: { value: 'дубликат' }
    } as unknown as Event);
    component.onFilterKeydown({
      key: 'Enter',
      preventDefault
    } as unknown as KeyboardEvent);
    component.onSortingChange({
      target: { value: 'score:asc' }
    } as unknown as Event);

    expect(storeMock.load).toHaveBeenCalledTimes(1);
    expect(storeMock.setUserNameFilter).toHaveBeenCalledWith('roman');
    expect(storeMock.setQuestTitleFilter).toHaveBeenCalledWith('Космос');
    expect(storeMock.setArchivedByUserNameFilter).toHaveBeenCalledWith('alice');
    expect(storeMock.setReasonFilter).toHaveBeenCalledWith('дубликат');
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(storeMock.applyView).toHaveBeenCalledTimes(1);
    expect(storeMock.setSorting).toHaveBeenCalledWith(
      QuestResultArchiveOrderField.Score,
      SortOrder.Asc
    );
  });

  it('auto-applies dirty controls on collapse and resets the expanded state', async () => {
    storeMock.isDirty.set(true);

    const fixture = TestBed.createComponent(Archive);
    const component = fixture.componentInstance as unknown as ArchiveComponentApi;

    await component.onControlsExpandedChange(false);
    component.resetView();

    expect(component.controlsExpanded()).toBe(false);
    expect(storeMock.applyView).toHaveBeenCalledTimes(1);
    expect(storeMock.resetView).toHaveBeenCalledTimes(1);
  });

  it('formats archived-by and reason labels for missing values', () => {
    const fixture = TestBed.createComponent(Archive);
    const component = fixture.componentInstance as unknown as ArchiveComponentApi;

    expect(component.archivedByLabel({ archivedBy: null })).toBe('Система');
    expect(component.reasonLabel({ reason: '   ' })).toBe(
      'Причина не указана'
    );
  });

  it('covers non-enter, sorting fallback, paging and refresh branches', () => {
    storeMock.effectiveAppliedView.set({
      pageIndex: 1,
      pageSize: 5,
      userNameContains: '',
      questTitleContains: '',
      archivedByUserNameContains: '',
      reasonContains: '',
      orderField: QuestResultArchiveOrderField.ArchivedAt,
      orderDirection: SortOrder.Desc,
    });

    const fixture = TestBed.createComponent(Archive);
    const component = fixture.componentInstance as unknown as ArchiveComponentApi;
    const preventDefault = vi.fn();

    component.onFilterKeydown({
      key: 'Escape',
      preventDefault,
    } as unknown as KeyboardEvent);
    component.onSortingChange({
      target: { value: 'completedAt:asc' },
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'id:desc' },
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'unexpected' },
    } as unknown as Event);
    component.onPageChange({ pageIndex: 1, pageSize: 10 });
    component.onPageChange({ pageIndex: 2, pageSize: 5 });
    component.refresh();
    component.applyView();

    expect(preventDefault).not.toHaveBeenCalled();
    expect(storeMock.applyView).toHaveBeenCalledTimes(1);
    expect(storeMock.refresh).toHaveBeenCalledTimes(1);
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      1,
      QuestResultArchiveOrderField.CompletedAt,
      SortOrder.Asc,
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      2,
      QuestResultArchiveOrderField.Id,
      SortOrder.Desc,
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      3,
      QuestResultArchiveOrderField.ArchivedAt,
      SortOrder.Desc,
    );
    expect(storeMock.setPageSize).toHaveBeenCalledWith(10);
    expect(storeMock.setPageIndex).toHaveBeenCalledWith(2);
  });

  it('keeps default archive summary labels when filters are untouched', async () => {
    const fixture = TestBed.createComponent(Archive);
    const component = fixture.componentInstance as unknown as ArchiveComponentApi;

    await component.onControlsExpandedChange(true);

    expect(component.controlsExpanded()).toBe(true);
    expect(component.sortingValue()).toBe('archivedAt:desc');
    expect(component.hasCustomAppliedControls()).toBe(false);
    expect(component.highlightActiveControlsLabel()).toBe(
      'Используются параметры по умолчанию',
    );
    expect(component.summaryItems()).toEqual([
      { key: 'userNameContains', label: 'Пользователь', value: 'Все' },
      { key: 'questTitleContains', label: 'Квест', value: 'Все' },
      {
        key: 'archivedByUserNameContains',
        label: 'Архивировал',
        value: 'Все',
      },
      { key: 'reason', label: 'Причина', value: 'Все' },
      {
        key: 'sorting',
        label: 'Сортировка',
        value: 'Дата архивации: сначала новые',
      },
    ]);
    expect(storeMock.applyView).not.toHaveBeenCalled();
  });

  it('builds custom archive summary labels and covers remaining sorting branches', () => {
    storeMock.view.set({
      userNameContains: '  roman  ',
      questTitleContains: '  Орбита  ',
      archivedByUserNameContains: '  admin  ',
      reasonContains: '  manual  ',
      orderField: QuestResultArchiveOrderField.Score,
      orderDirection: SortOrder.Desc
    });
    storeMock.effectiveAppliedView.set({
      pageIndex: 2,
      pageSize: 10,
      userNameContains: '  roman  ',
      questTitleContains: '  Орбита  ',
      archivedByUserNameContains: '  admin  ',
      reasonContains: '  manual  ',
      orderField: QuestResultArchiveOrderField.Score,
      orderDirection: SortOrder.Desc
    });

    const fixture = TestBed.createComponent(Archive);
    const component = fixture.componentInstance as unknown as ArchiveComponentApi;

    component.onSortingChange({
      target: { value: 'archivedAt:asc' }
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'completedAt:desc' }
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'score:desc' }
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'id:asc' }
    } as unknown as Event);

    expect(component.sortingValue()).toBe('score:desc');
    expect(component.hasCustomAppliedControls()).toBe(true);
    expect(component.highlightActiveControlsLabel()).toBe(
      'Активные параметры: Пользователь: roman; Квест: Орбита; Архивировал: admin; Причина: manual; Сортировка: Баллы: по убыванию'
    );
    expect(component.summaryItems()).toEqual([
      { key: 'userNameContains', label: 'Пользователь', value: 'roman' },
      { key: 'questTitleContains', label: 'Квест', value: 'Орбита' },
      {
        key: 'archivedByUserNameContains',
        label: 'Архивировал',
        value: 'admin'
      },
      { key: 'reason', label: 'Причина', value: 'manual' },
      {
        key: 'sorting',
        label: 'Сортировка',
        value: 'Баллы: по убыванию'
      }
    ]);
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      1,
      QuestResultArchiveOrderField.ArchivedAt,
      SortOrder.Asc
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      2,
      QuestResultArchiveOrderField.CompletedAt,
      SortOrder.Desc
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      3,
      QuestResultArchiveOrderField.Score,
      SortOrder.Desc
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      4,
      QuestResultArchiveOrderField.Id,
      SortOrder.Asc
    );
  });

  it('guards nullish DOM targets, dirty expanded state and unchanged paging', async () => {
    storeMock.isDirty.set(true);
    storeMock.effectiveAppliedView.set({
      pageIndex: 1,
      pageSize: 10,
      userNameContains: '',
      questTitleContains: '',
      archivedByUserNameContains: '',
      reasonContains: '',
      orderField: QuestResultArchiveOrderField.CompletedAt,
      orderDirection: SortOrder.Asc
    });

    const fixture = TestBed.createComponent(Archive);
    const component = fixture.componentInstance as unknown as ArchiveComponentApi;

    component.onUserNameInput({ target: null } as unknown as Event);
    component.onQuestTitleInput({ target: null } as unknown as Event);
    component.onArchivedByUserNameInput({ target: null } as unknown as Event);
    component.onReasonInput({ target: null } as unknown as Event);

    await component.onControlsExpandedChange(true);
    component.onPageChange({ pageIndex: 1, pageSize: 10 });

    expect(component.controlsExpanded()).toBe(true);
    expect(storeMock.applyView).not.toHaveBeenCalled();
    expect(storeMock.setPageSize).not.toHaveBeenCalled();
    expect(storeMock.setPageIndex).not.toHaveBeenCalled();
    expect(storeMock.setUserNameFilter).toHaveBeenCalledWith('');
    expect(storeMock.setQuestTitleFilter).toHaveBeenCalledWith('');
    expect(storeMock.setArchivedByUserNameFilter).toHaveBeenCalledWith('');
    expect(storeMock.setReasonFilter).toHaveBeenCalledWith('');
    expect(component.archivedByLabel({ archivedBy: { userName: 'super-admin' } })).toBe(
      'super-admin'
    );
    expect(component.reasonLabel({ reason: '  Вручную  ' })).toBe('Вручную');
  });
});
