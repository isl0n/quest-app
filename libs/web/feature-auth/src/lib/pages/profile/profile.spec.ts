import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { SortOrder } from '@quest-app/web-data-access-gql';
import { AuthSessionService } from '@quest-app/web-util-auth';

import { ProfileResultsStore } from '../../data-access/profile-results.store';
import { Profile } from './profile';

interface ProfileComponentApi {
  roleLabel(): string;
  controlsExpanded: WritableSignal<boolean>;
  questFilterOptions(): Array<{ id: string; title: string }>;
  hasCustomAppliedControls(): boolean;
  sortingValue(): string;
  highlightActiveControlsLabel(): string;
  summaryItems(): Array<{ key: 'quest' | 'sorting'; label: string; value: string }>;
  onQuestFilterChange(event: Event): void;
  onSortingChange(event: Event): void;
  onControlsExpandedChange(nextExpanded: boolean): Promise<void>;
  applyView(): void;
  refresh(): void;
  resetView(): void;
  showMore(): void;
}

describe('Profile', () => {
  let authSessionMock: {
    me: WritableSignal<{
      id: string;
      email: string;
      userName: string;
      role: 'USER' | 'ADMIN';
    } | null>;
    role: WritableSignal<'USER' | 'ADMIN' | null>;
  };
  let storeMock: {
    isDirty: WritableSignal<boolean>;
    isLoading: WritableSignal<boolean>;
    isReady: WritableSignal<boolean>;
    hasError: WritableSignal<boolean>;
    isEmpty: WritableSignal<boolean>;
    canLoadMore: WritableSignal<boolean>;
    errorMessage: WritableSignal<string | null>;
    sortedItems: WritableSignal<unknown[]>;
    questOptions: WritableSignal<Array<{ id: string; title: string }>>;
    selectedQuestTitle: WritableSignal<string | null>;
    selectedQuestId: WritableSignal<string | null>;
    view: WritableSignal<{
      questId: string | null;
      sortField: 'completedAt' | 'questTitle';
      sortDirection: SortOrder;
    }>;
    effectiveAppliedView: WritableSignal<{
      questId: string | null;
      sortField: 'completedAt' | 'questTitle';
      sortDirection: SortOrder;
    }>;
    load: ReturnType<typeof vi.fn>;
    applyView: ReturnType<typeof vi.fn>;
    reload: ReturnType<typeof vi.fn>;
    resetView: ReturnType<typeof vi.fn>;
    showMore: ReturnType<typeof vi.fn>;
    setQuestFilter: ReturnType<typeof vi.fn>;
    setSorting: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authSessionMock = {
      me: signal({
        id: 'user-1',
        email: 'user@example.com',
        userName: 'user',
        role: 'USER'
      }),
      role: signal('USER')
    };
    storeMock = {
      isDirty: signal(false),
      isLoading: signal(false),
      isReady: signal(true),
      hasError: signal(false),
      isEmpty: signal(false),
      canLoadMore: signal(true),
      errorMessage: signal(null),
      sortedItems: signal([]),
      questOptions: signal([{ id: 'quest-1', title: 'Космос' }]),
      selectedQuestTitle: signal(null),
      selectedQuestId: signal(null),
      view: signal({
        questId: null,
        sortField: 'completedAt',
        sortDirection: SortOrder.Desc
      }),
      effectiveAppliedView: signal({
        questId: null,
        sortField: 'completedAt',
        sortDirection: SortOrder.Desc
      }),
      load: vi.fn().mockResolvedValue(undefined),
      applyView: vi.fn().mockResolvedValue(undefined),
      reload: vi.fn().mockResolvedValue(undefined),
      resetView: vi.fn().mockResolvedValue(undefined),
      showMore: vi.fn().mockResolvedValue(undefined),
      setQuestFilter: vi.fn(),
      setSorting: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [
        provideRouter([]),
        { provide: AuthSessionService, useValue: authSessionMock },
        { provide: ProfileResultsStore, useValue: storeMock }
      ]
    }).compileComponents();
  });

  it('loads profile results on construction and derives the role label', () => {
    const fixture = TestBed.createComponent(Profile);
    const component = fixture.componentInstance as unknown as ProfileComponentApi;

    expect(storeMock.load).toHaveBeenCalledTimes(1);
    expect(component.roleLabel()).toBe('Пользователь');
  });

  it('maps filter, sorting, refresh and show-more actions to the store', () => {
    const fixture = TestBed.createComponent(Profile);
    const component = fixture.componentInstance as unknown as ProfileComponentApi;

    component.onQuestFilterChange({
      target: { value: 'quest-1' }
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'questTitle:asc' }
    } as unknown as Event);
    component.refresh();
    component.showMore();

    expect(storeMock.setQuestFilter).toHaveBeenCalledWith('quest-1');
    expect(storeMock.setSorting).toHaveBeenCalledWith(
      'questTitle',
      SortOrder.Asc
    );
    expect(storeMock.reload).toHaveBeenCalledTimes(1);
    expect(storeMock.showMore).toHaveBeenCalledTimes(1);
  });

  it('covers fallback filter and sorting branches for empty targets and unknown values', () => {
    const fixture = TestBed.createComponent(Profile);
    const component = fixture.componentInstance as unknown as ProfileComponentApi;

    component.onQuestFilterChange({ target: null } as unknown as Event);
    component.onSortingChange({
      target: { value: 'completedAt:asc' },
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'questTitle:desc' },
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'unexpected' },
    } as unknown as Event);

    expect(storeMock.setQuestFilter).toHaveBeenCalledWith(null);
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      1,
      'completedAt',
      SortOrder.Asc,
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      2,
      'questTitle',
      SortOrder.Desc,
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      3,
      'completedAt',
      SortOrder.Desc,
    );
  });

  it('applies dirty controls on collapse and resets the panel state', async () => {
    storeMock.isDirty.set(true);

    const fixture = TestBed.createComponent(Profile);
    const component = fixture.componentInstance as unknown as ProfileComponentApi;

    await component.onControlsExpandedChange(false);
    component.resetView();

    expect(component.controlsExpanded()).toBe(false);
    expect(storeMock.applyView).toHaveBeenCalledTimes(1);
    expect(storeMock.resetView).toHaveBeenCalledTimes(1);
  });

  it('derives admin labels and prepends the selected quest when it is missing from the current options', () => {
    authSessionMock.role.set('ADMIN');
    storeMock.view.set({
      questId: 'quest-9',
      sortField: 'questTitle',
      sortDirection: SortOrder.Asc,
    });
    storeMock.effectiveAppliedView.set({
      questId: 'quest-9',
      sortField: 'questTitle',
      sortDirection: SortOrder.Asc,
    });
    storeMock.selectedQuestTitle.set('Скрытый квест');

    const fixture = TestBed.createComponent(Profile);
    const component = fixture.componentInstance as unknown as ProfileComponentApi;

    expect(component.roleLabel()).toBe('Администратор');
    expect(component.questFilterOptions()[0]).toEqual({
      id: 'quest-9',
      title: 'Скрытый квест',
    });
    expect(component.hasCustomAppliedControls()).toBe(true);
    expect(component.highlightActiveControlsLabel()).toContain('Квест: Скрытый квест');
    expect(component.highlightActiveControlsLabel()).toContain(
      'Сортировка: По названию квеста: А → Я',
    );
    expect(component.summaryItems()).toEqual([
      { key: 'quest', label: 'Квест', value: 'Скрытый квест' },
      {
        key: 'sorting',
        label: 'Сортировка',
        value: 'По названию квеста: А → Я',
      },
    ]);
  });

  it('does not auto-apply controls on collapse when the view is already clean', async () => {
    const fixture = TestBed.createComponent(Profile);
    const component = fixture.componentInstance as unknown as ProfileComponentApi;

    await component.onControlsExpandedChange(true);
    await component.onControlsExpandedChange(false);
    component.applyView();

    expect(storeMock.applyView).toHaveBeenCalledTimes(1);
    expect(component.controlsExpanded()).toBe(false);
  });

  it('keeps default labels when no custom profile controls are applied', () => {
    const fixture = TestBed.createComponent(Profile);
    const component = fixture.componentInstance as unknown as ProfileComponentApi;

    expect(component.sortingValue()).toBe('completedAt:desc');
    expect(component.hasCustomAppliedControls()).toBe(false);
    expect(component.highlightActiveControlsLabel()).toBe(
      'Используются параметры по умолчанию',
    );
    expect(component.summaryItems()).toEqual([
      { key: 'quest', label: 'Квест', value: 'Все квесты' },
      {
        key: 'sorting',
        label: 'Сортировка',
        value: 'По дате выполнения: сначала новые',
      },
    ]);
  });

  it('uses generic fallback copy when a selected quest title is unavailable', () => {
    storeMock.view.set({
      questId: 'quest-9',
      sortField: 'completedAt',
      sortDirection: SortOrder.Desc,
    });
    storeMock.effectiveAppliedView.set({
      questId: 'quest-9',
      sortField: 'completedAt',
      sortDirection: SortOrder.Desc,
    });

    const fixture = TestBed.createComponent(Profile);
    const component = fixture.componentInstance as unknown as ProfileComponentApi;

    expect(component.questFilterOptions()[0]).toEqual({
      id: 'quest-9',
      title: 'Выбранный квест',
    });
    expect(component.summaryItems()[0]).toEqual({
      key: 'quest',
      label: 'Квест',
      value: 'Выбранный квест',
    });
  });
});
