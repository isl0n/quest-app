import { DOCUMENT } from '@angular/common';
import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  ParamMap,
  provideRouter,
  Router,
} from '@angular/router';
import { Apollo } from 'apollo-angular';
import { MatDialog } from '@angular/material/dialog';
import { BehaviorSubject, of } from 'rxjs';
import { vi } from 'vitest';

import {
  QuestResultOrderField,
  SortOrder
} from '@quest-app/web-data-access-gql';
import { QaToastService } from '@quest-app/web-ui';
import { AuthSessionService } from '@quest-app/web-util-auth';

import { QuestCardStore } from '../../data-access/quest-card.store';
import { QuestResultsStore } from '../../data-access/quest-results.store';
import { QuestCard } from './quest-card';

interface QuestCardComponentApi {
  playLink(): string | null;
  highlightActiveControlsLabel(): string;
  summaryItems(): Array<{ key: string; label: string; value: string }>;
  onResultSortingChange(event: Event): void;
  onControlsExpandedChange(nextExpanded: boolean): Promise<void>;
  applyView(): void;
  resetView(): void;
  reload(): void;
  reloadResults(): void;
  onPageChange(event: { pageIndex: number; pageSize: number }): void;
  copyPlayLink(): Promise<void>;
  confirmDeleteQuest(): Promise<void>;
  archiveResult(result: {
    id: string;
    completedAt: string;
    score: number;
    user: { userName: string; email: string };
  }): Promise<void>;
}

describe('QuestCard', () => {
  let routeParamMap$: BehaviorSubject<ParamMap>;
  let cardStoreMock: {
    quest: WritableSignal<{
      id: string;
      title: string;
      isDraft: boolean;
      createdAt: string;
      description: string;
      author: { id: string; userName: string; email: string };
      _count: { questions: number };
    } | null>;
    isDeleting: WritableSignal<boolean>;
    hasPassStatusError: WritableSignal<boolean>;
    ctaLabel: WritableSignal<string>;
    ctaHint: WritableSignal<string>;
    canStart: WritableSignal<boolean>;
    isLoading: WritableSignal<boolean>;
    isNotFound: WritableSignal<boolean>;
    hasError: WritableSignal<boolean>;
    errorMessage: WritableSignal<string | null>;
    load: ReturnType<typeof vi.fn>;
    reload: ReturnType<typeof vi.fn>;
    reset: ReturnType<typeof vi.fn>;
    deleteQuest: ReturnType<typeof vi.fn>;
  };
  let resultsStoreMock: {
    isDirty: WritableSignal<boolean>;
    isLoading: WritableSignal<boolean>;
    hasError: WritableSignal<boolean>;
    isEmpty: WritableSignal<boolean>;
    errorMessage: WritableSignal<string | null>;
    items: WritableSignal<unknown[]>;
    totalCount: WritableSignal<number>;
    effectiveAppliedView: WritableSignal<{
      pageIndex: number;
      pageSize: number;
      orderField: QuestResultOrderField;
      orderDirection: SortOrder;
    }>;
    effectiveDraftView: WritableSignal<{
      orderField: QuestResultOrderField;
      orderDirection: SortOrder;
    }>;
    latestResult: WritableSignal<unknown | null>;
    canGoPreviousPage: WritableSignal<boolean>;
    load: ReturnType<typeof vi.fn>;
    reload: ReturnType<typeof vi.fn>;
    reset: ReturnType<typeof vi.fn>;
    setSorting: ReturnType<typeof vi.fn>;
    applyView: ReturnType<typeof vi.fn>;
    resetView: ReturnType<typeof vi.fn>;
    setPageSize: ReturnType<typeof vi.fn>;
    setPageIndex: ReturnType<typeof vi.fn>;
    goToPreviousPage: ReturnType<typeof vi.fn>;
  };
  let authSessionMock: {
    isAdmin: WritableSignal<boolean>;
  };
  let toastMock: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
  };
  let apolloMock: {
    mutate: ReturnType<typeof vi.fn>;
    query: ReturnType<typeof vi.fn>;
  };
  let dialogMock: {
    open: ReturnType<typeof vi.fn>;
  };
  let router: Router;
  let navigateSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    routeParamMap$ = new BehaviorSubject(convertToParamMap({ id: 'quest-1' }));
    cardStoreMock = {
      quest: signal({
        id: 'quest-1',
        title: 'Космический квест',
        isDraft: false,
        createdAt: '2026-03-29T10:15:00.000Z',
        description: 'Описание',
        author: {
          id: 'author-1',
          userName: 'admin',
          email: 'admin@example.com'
        },
        _count: { questions: 3 }
      }),
      isDeleting: signal(false),
      hasPassStatusError: signal(false),
      ctaLabel: signal('Начать'),
      ctaHint: signal('Можно начинать.'),
      canStart: signal(true),
      isLoading: signal(false),
      isNotFound: signal(false),
      hasError: signal(false),
      errorMessage: signal(null),
      load: vi.fn().mockResolvedValue(undefined),
      reload: vi.fn().mockResolvedValue(undefined),
      reset: vi.fn(),
      deleteQuest: vi.fn().mockResolvedValue(undefined)
    };
    resultsStoreMock = {
      isDirty: signal(false),
      isLoading: signal(false),
      hasError: signal(false),
      isEmpty: signal(false),
      errorMessage: signal(null),
      items: signal([]),
      totalCount: signal(0),
      effectiveAppliedView: signal({
        pageIndex: 0,
        pageSize: 5,
        orderField: QuestResultOrderField.CompletedAt,
        orderDirection: SortOrder.Desc
      }),
      effectiveDraftView: signal({
        orderField: QuestResultOrderField.CompletedAt,
        orderDirection: SortOrder.Desc
      }),
      latestResult: signal(null),
      canGoPreviousPage: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      reload: vi.fn().mockResolvedValue(undefined),
      reset: vi.fn(),
      setSorting: vi.fn(),
      applyView: vi.fn().mockResolvedValue(undefined),
      resetView: vi.fn().mockResolvedValue(undefined),
      setPageSize: vi.fn().mockResolvedValue(undefined),
      setPageIndex: vi.fn().mockResolvedValue(undefined),
      goToPreviousPage: vi.fn().mockResolvedValue(undefined)
    };
    authSessionMock = {
      isAdmin: signal(true)
    };
    toastMock = {
      success: vi.fn(),
      error: vi.fn()
    };
    apolloMock = {
      mutate: vi.fn(),
      query: vi.fn()
    };
    dialogMock = {
      open: vi.fn()
    };

    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: vi.fn().mockResolvedValue(undefined)
      }
    });

    await TestBed.configureTestingModule({
      imports: [QuestCard],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: apolloMock },
        { provide: MatDialog, useValue: dialogMock },
        { provide: QaToastService, useValue: toastMock },
        { provide: AuthSessionService, useValue: authSessionMock },
        { provide: QuestCardStore, useValue: cardStoreMock },
        { provide: QuestResultsStore, useValue: resultsStoreMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: routeParamMap$.value },
            paramMap: routeParamMap$.asObservable()
          }
        }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads quest and results on route init and builds the play link for published quests', () => {
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    fixture.detectChanges();

    expect(cardStoreMock.load).toHaveBeenCalledWith('quest-1');
    expect(resultsStoreMock.load).toHaveBeenCalledWith('quest-1');
    expect(component.playLink()).toContain('/quests/quest-1/play');
  });

  it('maps admin result sorting changes and applies dirty controls on collapse', async () => {
    resultsStoreMock.isDirty.set(true);

    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    component.onResultSortingChange({
      target: { value: 'score:asc' }
    } as unknown as Event);
    await component.onControlsExpandedChange(false);

    expect(resultsStoreMock.setSorting).toHaveBeenCalledWith(
      QuestResultOrderField.Score,
      SortOrder.Asc
    );
    expect(resultsStoreMock.applyView).toHaveBeenCalledTimes(1);
  });

  it('keeps expanded controls as a clean no-op and exposes default sorting summary copy', async () => {
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    await component.onControlsExpandedChange(true);

    expect(resultsStoreMock.applyView).not.toHaveBeenCalled();
    expect(component.highlightActiveControlsLabel()).toBe(
      'Используются параметры по умолчанию'
    );
    expect(component.summaryItems()).toEqual([
      {
        key: 'sorting',
        label: 'Сортировка',
        value: 'По дате выполнения: сначала новые'
      }
    ]);
  });

  it('delegates explicit result reload and pagination actions to the results store', () => {
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    component.reload();
    component.reloadResults();
    component.applyView();
    component.resetView();
    component.onPageChange({ pageIndex: 0, pageSize: 10 });
    component.onPageChange({ pageIndex: 2, pageSize: 5 });

    expect(cardStoreMock.reload).toHaveBeenCalledTimes(1);
    expect(resultsStoreMock.reload).toHaveBeenCalledTimes(2);
    expect(resultsStoreMock.applyView).toHaveBeenCalledTimes(1);
    expect(resultsStoreMock.resetView).toHaveBeenCalledTimes(1);
    expect(resultsStoreMock.setPageSize).toHaveBeenCalledWith(10);
    expect(resultsStoreMock.setPageIndex).toHaveBeenCalledWith(2);
  });

  it('falls back to default sorting for unknown select values', () => {
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    component.onResultSortingChange({
      target: { value: 'unexpected:value' }
    } as unknown as Event);

    expect(resultsStoreMock.setSorting).toHaveBeenCalledWith(
      QuestResultOrderField.CompletedAt,
      SortOrder.Desc
    );
  });

  it('covers the remaining explicit sorting branches and skips no-op page changes', () => {
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    component.onResultSortingChange({
      target: { value: 'completedAt:asc' }
    } as unknown as Event);
    component.onResultSortingChange({
      target: { value: 'score:desc' }
    } as unknown as Event);
    component.onPageChange({ pageIndex: 0, pageSize: 5 });

    expect(resultsStoreMock.setSorting).toHaveBeenCalledWith(
      QuestResultOrderField.CompletedAt,
      SortOrder.Asc
    );
    expect(resultsStoreMock.setSorting).toHaveBeenCalledWith(
      QuestResultOrderField.Score,
      SortOrder.Desc
    );
    expect(resultsStoreMock.setPageSize).not.toHaveBeenCalled();
    expect(resultsStoreMock.setPageIndex).not.toHaveBeenCalled();
  });

  it('copies the play link to clipboard and shows a success toast', async () => {
    const clipboard = window.navigator.clipboard as unknown as {
      writeText: ReturnType<typeof vi.fn>;
    };
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    await component.copyPlayLink();

    expect(clipboard.writeText).toHaveBeenCalledTimes(1);
    expect(toastMock.success).toHaveBeenCalledWith('Ссылка скопирована.');
  });

  it('falls back to execCommand copy when the clipboard API is unavailable', async () => {
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;
    const documentWithExecCommand = fixture.componentRef.injector.get(DOCUMENT) as Document & {
      execCommand: ReturnType<typeof vi.fn>;
    };

    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: undefined
    });
    documentWithExecCommand.execCommand = vi.fn(() => true);

    await component.copyPlayLink();

    expect(documentWithExecCommand.execCommand).toHaveBeenCalledWith('copy');
    expect(toastMock.success).toHaveBeenCalledWith('Ссылка скопирована.');
  });

  it('shows an error toast when both clipboard strategies fail', async () => {
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;
    const documentWithExecCommand = fixture.componentRef.injector.get(DOCUMENT) as Document & {
      execCommand: ReturnType<typeof vi.fn>;
    };

    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: undefined
    });
    documentWithExecCommand.execCommand = vi.fn(() => false);

    await component.copyPlayLink();

    expect(toastMock.error).toHaveBeenCalledWith(
      'Не получилось скопировать ссылку.'
    );
  });

  it('resets both stores when the route id becomes empty', async () => {
    const fixture = TestBed.createComponent(QuestCard);

    fixture.detectChanges();
    routeParamMap$.next(convertToParamMap({}));
    await fixture.whenStable();

    expect(cardStoreMock.reset).toHaveBeenCalledTimes(1);
    expect(resultsStoreMock.reset).toHaveBeenCalledTimes(1);
  });

  it('rejects copy when the quest is still a draft and there is no public play link', async () => {
    const quest = cardStoreMock.quest();

    if (!quest) {
      throw new Error('Expected seeded quest in test setup.');
    }

    cardStoreMock.quest.set({
      ...quest,
      isDraft: true,
    });
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    expect(component.playLink()).toBeNull();

    await component.copyPlayLink();

    expect(toastMock.error).toHaveBeenCalledWith('Ссылку пока нельзя скопировать.');
  });

  it('skips quest deletion when there is no loaded quest', async () => {
    cardStoreMock.quest.set(null);
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    await component.confirmDeleteQuest();

    expect(dialogMock.open).not.toHaveBeenCalled();
    expect(cardStoreMock.deleteQuest).not.toHaveBeenCalled();
  });

  it('cancels quest deletion when the confirmation dialog is dismissed', async () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false),
    });
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    await component.confirmDeleteQuest();

    expect(cardStoreMock.deleteQuest).not.toHaveBeenCalled();
    expect(toastMock.success).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('deletes the quest after confirmation and navigates back to the quests list', async () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    await component.confirmDeleteQuest();

    expect(cardStoreMock.deleteQuest).toHaveBeenCalledTimes(1);
    expect(toastMock.success).toHaveBeenCalledWith(
      'Квест «Космический квест» удалён.',
    );
    expect(navigateSpy).toHaveBeenCalledWith(['/quests']);
  });

  it('skips quest deletion when the caller is not admin or deletion is already pending', async () => {
    authSessionMock.isAdmin.set(false);
    cardStoreMock.isDeleting.set(true);
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    await component.confirmDeleteQuest();

    expect(dialogMock.open).not.toHaveBeenCalled();
    expect(cardStoreMock.deleteQuest).not.toHaveBeenCalled();
  });

  it('shows the exact delete failure message from the store', async () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });
    cardStoreMock.deleteQuest.mockRejectedValue(
      new Error('Нельзя удалить опубликованный квест')
    );
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    await component.confirmDeleteQuest();

    expect(toastMock.error).toHaveBeenCalledWith(
      'Нельзя удалить опубликованный квест'
    );
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('skips archiving when the archive dialog is cancelled', async () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(undefined),
    });
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    await component.archiveResult({
      id: 'result-1',
      completedAt: '2026-03-29T10:15:00.000Z',
      score: 8,
      user: { userName: 'roman', email: 'roman@example.com' },
    });

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(toastMock.success).not.toHaveBeenCalled();
    expect(toastMock.error).not.toHaveBeenCalled();
  });

  it('goes to the previous page after archive when the current page becomes empty', async () => {
    resultsStoreMock.items.set([
      {
        id: 'result-1',
        completedAt: '2026-03-29T10:15:00.000Z',
        score: 8,
        user: { userName: 'roman', email: 'roman@example.com' },
      },
    ]);
    resultsStoreMock.canGoPreviousPage.set(true);
    dialogMock.open.mockReturnValue({
      afterClosed: () => of({ reason: undefined }),
    });
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          questResultArchiveCreate: {
            id: 'archive-1',
          },
        },
      }),
    );
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    await component.archiveResult({
      id: 'result-1',
      completedAt: '2026-03-29T10:15:00.000Z',
      score: 8,
      user: { userName: 'roman', email: 'roman@example.com' },
    });

    expect(resultsStoreMock.goToPreviousPage).toHaveBeenCalledTimes(1);
    expect(resultsStoreMock.reload).not.toHaveBeenCalled();
    expect(toastMock.success).toHaveBeenCalledWith(
      'Результат пользователя «roman» перенесён в архив.',
    );
  });

  it('reloads current results after archive and forwards the trimmed reason to the mutation', async () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of({ reason: 'нужна проверка' }),
    });
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          questResultArchiveCreate: {
            id: 'archive-1',
          },
        },
      }),
    );
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    await component.archiveResult({
      id: 'result-1',
      completedAt: '2026-03-29T10:15:00.000Z',
      score: 8,
      user: { userName: 'roman', email: 'roman@example.com' },
    });

    expect(apolloMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: {
            questResultId: 'result-1',
            reason: 'нужна проверка',
          },
        },
      }),
    );
    expect(resultsStoreMock.reload).toHaveBeenCalledTimes(1);
    expect(resultsStoreMock.goToPreviousPage).not.toHaveBeenCalled();
  });

  it('skips archive creation when the caller is not admin', async () => {
    authSessionMock.isAdmin.set(false);
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    await component.archiveResult({
      id: 'result-1',
      completedAt: '2026-03-29T10:15:00.000Z',
      score: 8,
      user: { userName: 'roman', email: 'roman@example.com' },
    });

    expect(dialogMock.open).not.toHaveBeenCalled();
    expect(apolloMock.mutate).not.toHaveBeenCalled();
  });

  it('skips archive creation when another archive transfer is already pending', async () => {
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;
    const internalApi = component as unknown as {
      archivePendingResultId: WritableSignal<string | null>;
    };

    internalApi.archivePendingResultId.set('result-1');

    await component.archiveResult({
      id: 'result-2',
      completedAt: '2026-03-29T11:15:00.000Z',
      score: 4,
      user: { userName: 'anna', email: 'anna@example.com' },
    });

    expect(dialogMock.open).not.toHaveBeenCalled();
    expect(apolloMock.mutate).not.toHaveBeenCalled();
  });

  it('shows the exact archive failure message when the backend does not confirm the transfer', async () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of({ reason: 'дубликат' }),
    });
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          questResultArchiveCreate: null,
        },
      }),
    );
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    await component.archiveResult({
      id: 'result-1',
      completedAt: '2026-03-29T10:15:00.000Z',
      score: 8,
      user: { userName: 'roman', email: 'roman@example.com' },
    });

    expect(toastMock.error).toHaveBeenCalledWith(
      'Не удалось подтвердить перенос результата в архив.',
    );
  });

  it('maps archive transport failures to the surfaced error message', async () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of({ reason: undefined }),
    });
    apolloMock.mutate.mockImplementation(() => {
      throw new Error('Импорт архива временно недоступен');
    });
    const fixture = TestBed.createComponent(QuestCard);
    const component = fixture.componentInstance as unknown as QuestCardComponentApi;

    await component.archiveResult({
      id: 'result-1',
      completedAt: '2026-03-29T10:15:00.000Z',
      score: 8,
      user: { userName: 'roman', email: 'roman@example.com' },
    });

    expect(toastMock.error).toHaveBeenCalledWith(
      'Импорт архива временно недоступен'
    );
  });
});
