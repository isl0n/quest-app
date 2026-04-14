import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import {
  QuestOrderField,
  SortOrder
} from '@quest-app/web-data-access-gql';

import { QuestsListStore } from '../../data-access/quests-list.store';
import { QuestsList } from './quests-list';

interface QuestsListComponentApi {
  subtitle(): string;
  controlsExpanded: WritableSignal<boolean>;
  sortingValue(): string;
  draftFilterValue(): 'all' | 'published' | 'draft';
  hasCustomAppliedControls(): boolean;
  highlightActiveControlsLabel(): string;
  summaryItems(): Array<{
    key: 'search' | 'sorting' | 'status';
    label: string;
    value: string;
  }>;
  onTitleInput(event: Event): void;
  onTitleKeydown(event: KeyboardEvent): void;
  onSortingChange(event: Event): void;
  onDraftFilterChange(event: Event): void;
  onControlsExpandedChange(nextExpanded: boolean): Promise<void>;
  applyView(): void;
  refresh(): void;
  resetView(): void;
  selectQuest(questId: string): void;
  onPageChange(event: { pageIndex: number; pageSize: number }): void;
}

describe('QuestsList', () => {
  let storeMock: {
    isAdmin: WritableSignal<boolean>;
    isDirty: WritableSignal<boolean>;
    isLoading: WritableSignal<boolean>;
    hasError: WritableSignal<boolean>;
    isEmpty: WritableSignal<boolean>;
    items: WritableSignal<unknown[]>;
    totalCount: WritableSignal<number>;
    errorMessage: WritableSignal<string | null>;
    view: WritableSignal<{
      titleContains: string;
      orderField: QuestOrderField;
      orderDirection: SortOrder;
      isDraft: boolean | null;
      selectedQuestId: string | null;
    }>;
    appliedView: WritableSignal<{
      pageIndex: number;
      pageSize: number;
    }>;
    effectiveAppliedView: WritableSignal<{
      titleContains: string;
      orderField: QuestOrderField;
      orderDirection: SortOrder;
      isDraft: boolean | null;
    }>;
    load: ReturnType<typeof vi.fn>;
    setTitleFilter: ReturnType<typeof vi.fn>;
    setSorting: ReturnType<typeof vi.fn>;
    setDraftFilter: ReturnType<typeof vi.fn>;
    applyView: ReturnType<typeof vi.fn>;
    refresh: ReturnType<typeof vi.fn>;
    resetView: ReturnType<typeof vi.fn>;
    selectQuest: ReturnType<typeof vi.fn>;
    setPageSize: ReturnType<typeof vi.fn>;
    setPageIndex: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    storeMock = {
      isAdmin: signal(false),
      isDirty: signal(false),
      isLoading: signal(false),
      hasError: signal(false),
      isEmpty: signal(false),
      items: signal([]),
      totalCount: signal(0),
      errorMessage: signal(null),
      view: signal({
        titleContains: '',
        orderField: QuestOrderField.CreatedAt,
        orderDirection: SortOrder.Desc,
        isDraft: null,
        selectedQuestId: null
      }),
      appliedView: signal({
        pageIndex: 0,
        pageSize: 6
      }),
      effectiveAppliedView: signal({
        titleContains: '',
        orderField: QuestOrderField.CreatedAt,
        orderDirection: SortOrder.Desc,
        isDraft: null
      }),
      load: vi.fn().mockResolvedValue(undefined),
      setTitleFilter: vi.fn(),
      setSorting: vi.fn(),
      setDraftFilter: vi.fn(),
      applyView: vi.fn().mockResolvedValue(undefined),
      refresh: vi.fn().mockResolvedValue(undefined),
      resetView: vi.fn().mockResolvedValue(undefined),
      selectQuest: vi.fn(),
      setPageSize: vi.fn().mockResolvedValue(undefined),
      setPageIndex: vi.fn().mockResolvedValue(undefined)
    };

    await TestBed.configureTestingModule({
      imports: [QuestsList],
      providers: [
        provideRouter([]),
        { provide: QuestsListStore, useValue: storeMock }
      ]
    }).compileComponents();
  });

  it('loads the list on construction and derives the user subtitle', () => {
    const fixture = TestBed.createComponent(QuestsList);
    const component = fixture.componentInstance as unknown as QuestsListComponentApi;

    expect(storeMock.load).toHaveBeenCalledTimes(1);
    expect(component.subtitle()).toBe(
      'Выберите квест для просмотра и прохождения.'
    );
  });

  it('maps filter changes to the store draft view actions', () => {
    const fixture = TestBed.createComponent(QuestsList);
    const component = fixture.componentInstance as unknown as QuestsListComponentApi;
    const preventDefault = vi.fn();

    component.onTitleInput({
      target: { value: 'Космос' }
    } as unknown as Event);
    component.onTitleKeydown({
      key: 'Enter',
      preventDefault
    } as unknown as KeyboardEvent);
    component.onSortingChange({
      target: { value: 'title:asc' }
    } as unknown as Event);
    component.onDraftFilterChange({
      target: { value: 'draft' }
    } as unknown as Event);

    expect(storeMock.setTitleFilter).toHaveBeenCalledWith('Космос');
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(storeMock.applyView).toHaveBeenCalledTimes(1);
    expect(storeMock.setSorting).toHaveBeenCalledWith(
      QuestOrderField.Title,
      SortOrder.Asc
    );
    expect(storeMock.setDraftFilter).toHaveBeenCalledWith(true);
  });

  it('auto-applies dirty controls when the panel is collapsed and resets the expanded state', async () => {
    storeMock.isDirty.set(true);

    const fixture = TestBed.createComponent(QuestsList);
    const component = fixture.componentInstance as unknown as QuestsListComponentApi;

    await component.onControlsExpandedChange(false);
    component.resetView();

    expect(component.controlsExpanded()).toBe(false);
    expect(storeMock.applyView).toHaveBeenCalledTimes(1);
    expect(storeMock.resetView).toHaveBeenCalledTimes(1);
  });

  it('derives admin subtitle, status labels and active-summary copy for custom filters', () => {
    storeMock.isAdmin.set(true);
    storeMock.view.set({
      titleContains: 'Марс',
      orderField: QuestOrderField.Title,
      orderDirection: SortOrder.Asc,
      isDraft: false,
      selectedQuestId: null,
    });
    storeMock.effectiveAppliedView.set({
      titleContains: 'Марс',
      orderField: QuestOrderField.Title,
      orderDirection: SortOrder.Asc,
      isDraft: false,
    });

    const fixture = TestBed.createComponent(QuestsList);
    const component = fixture.componentInstance as unknown as QuestsListComponentApi;

    expect(component.subtitle()).toBe(
      'Управляйте опубликованными квестами и черновиками.',
    );
    expect(component.sortingValue()).toBe('title:asc');
    expect(component.draftFilterValue()).toBe('published');
    expect(component.hasCustomAppliedControls()).toBe(true);
    expect(component.highlightActiveControlsLabel()).toContain('Поиск: Марс');
    expect(component.highlightActiveControlsLabel()).toContain(
      'Статус: Только опубликованные',
    );
    expect(component.highlightActiveControlsLabel()).toContain(
      'Сортировка: По названию: А → Я',
    );
    expect(component.summaryItems()).toEqual([
      { key: 'search', label: 'Поиск', value: 'Марс' },
      {
        key: 'sorting',
        label: 'Сортировка',
        value: 'По названию: А → Я',
      },
      {
        key: 'status',
        label: 'Статус',
        value: 'Только опубликованные',
      },
    ]);
  });

  it('covers extra keyboard, sorting, draft, paging and action delegation branches', async () => {
    storeMock.appliedView.set({
      pageIndex: 1,
      pageSize: 6,
    });

    const fixture = TestBed.createComponent(QuestsList);
    const component = fixture.componentInstance as unknown as QuestsListComponentApi;
    const preventDefault = vi.fn();

    component.onTitleKeydown({
      key: 'Escape',
      preventDefault,
    } as unknown as KeyboardEvent);
    component.onSortingChange({
      target: { value: 'createdAt:asc' },
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'title:desc' },
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'unexpected' },
    } as unknown as Event);
    component.onDraftFilterChange({
      target: { value: 'published' },
    } as unknown as Event);
    component.onDraftFilterChange({
      target: { value: 'all' },
    } as unknown as Event);
    await component.onControlsExpandedChange(true);
    component.applyView();
    component.refresh();
    component.selectQuest('quest-9');
    component.onPageChange({ pageIndex: 1, pageSize: 12 });
    component.onPageChange({ pageIndex: 2, pageSize: 6 });

    expect(preventDefault).not.toHaveBeenCalled();
    expect(component.controlsExpanded()).toBe(true);
    expect(storeMock.applyView).toHaveBeenCalledTimes(1);
    expect(storeMock.refresh).toHaveBeenCalledTimes(1);
    expect(storeMock.selectQuest).toHaveBeenCalledWith('quest-9');
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      1,
      QuestOrderField.CreatedAt,
      SortOrder.Asc,
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      2,
      QuestOrderField.Title,
      SortOrder.Desc,
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      3,
      QuestOrderField.CreatedAt,
      SortOrder.Desc,
    );
    expect(storeMock.setDraftFilter).toHaveBeenNthCalledWith(1, false);
    expect(storeMock.setDraftFilter).toHaveBeenNthCalledWith(2, null);
    expect(storeMock.setPageSize).toHaveBeenCalledWith(12);
    expect(storeMock.setPageIndex).toHaveBeenCalledWith(2);
  });

  it('keeps default labels when the quests list uses the default user view', () => {
    const fixture = TestBed.createComponent(QuestsList);
    const component = fixture.componentInstance as unknown as QuestsListComponentApi;

    expect(component.sortingValue()).toBe('createdAt:desc');
    expect(component.draftFilterValue()).toBe('all');
    expect(component.hasCustomAppliedControls()).toBe(false);
    expect(component.highlightActiveControlsLabel()).toBe(
      'Используются параметры по умолчанию',
    );
    expect(component.summaryItems()).toEqual([
      { key: 'search', label: 'Поиск', value: 'Все квесты' },
      {
        key: 'sorting',
        label: 'Сортировка',
        value: 'Сначала новые',
      },
    ]);
  });
});
