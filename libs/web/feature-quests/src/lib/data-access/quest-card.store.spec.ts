import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { type Observable, Subject, of, throwError } from 'rxjs';

import {
  QuestPassAvailabilityStatus,
  type QuestPassStatusQuery,
  type QuestQuery
} from '@quest-app/web-data-access-gql';

import type { LoadState, PassStatusLoadState } from './quest-card.store';
import { QuestCardStore } from './quest-card.store';

const QUEST = {
  __typename: 'Quest',
  id: 'quest-1',
  title: 'Лабиринт дракона',
  description: 'Тестовый квест',
  createdAt: '2026-03-29T12:00:00.000Z',
  isDraft: false,
  author: {
    __typename: 'User',
    id: 'user-1',
    userName: 'admin',
    email: 'admin@example.com'
  },
  _count: {
    __typename: 'QuestCount',
    questions: 3
  }
} satisfies NonNullable<QuestQuery['quest']>;

const QUEST_QUERY_RESULT: QuestQuery = {
  __typename: 'Query',
  quest: QUEST
};

const DRAFT_PREVIEW_PASS_STATUS = {
  __typename: 'QuestPassStatusDto',
  questId: QUEST.id,
  canStart: true,
  status: QuestPassAvailabilityStatus.DraftAdminPreview,
  persistedOnComplete: false,
  existingResultId: null
} satisfies NonNullable<QuestPassStatusQuery['questPassStatus']>;

const DRAFT_PREVIEW_PASS_STATUS_QUERY: QuestPassStatusQuery = {
  __typename: 'Query',
  questPassStatus: DRAFT_PREVIEW_PASS_STATUS
};

const ALREADY_COMPLETED_PASS_STATUS = {
  __typename: 'QuestPassStatusDto',
  questId: QUEST.id,
  canStart: false,
  status: QuestPassAvailabilityStatus.AlreadyCompleted,
  persistedOnComplete: true,
  existingResultId: 'result-1'
} satisfies NonNullable<QuestPassStatusQuery['questPassStatus']>;

const ALREADY_COMPLETED_PASS_STATUS_QUERY: QuestPassStatusQuery = {
  __typename: 'Query',
  questPassStatus: ALREADY_COMPLETED_PASS_STATUS
};

const AVAILABLE_PASS_STATUS = {
  __typename: 'QuestPassStatusDto',
  questId: 'quest-2',
  canStart: true,
  status: QuestPassAvailabilityStatus.Available,
  persistedOnComplete: true,
  existingResultId: null
} satisfies NonNullable<QuestPassStatusQuery['questPassStatus']>;

const AVAILABLE_PASS_STATUS_QUERY: QuestPassStatusQuery = {
  __typename: 'Query',
  questPassStatus: AVAILABLE_PASS_STATUS
};

const SECOND_QUEST = {
  ...QUEST,
  id: 'quest-2',
  title: 'Башня времени'
} satisfies NonNullable<QuestQuery['quest']>;

const SECOND_QUEST_QUERY_RESULT: QuestQuery = {
  __typename: 'Query',
  quest: SECOND_QUEST
};

interface QuestCardStoreUnderTest {
  questId(): string | null;
  quest(): QuestQuery['quest'] | null;
  loadState(): LoadState;
  isIdle(): boolean;
  isLoading(): boolean;
  isReady(): boolean;
  isNotFound(): boolean;
  hasError(): boolean;
  errorMessage(): string | null;
  pendingDeleteQuestId(): string | null;
  passStatus(): QuestPassStatusQuery['questPassStatus'] | null;
  passStatusLoadState(): PassStatusLoadState;
  passStatusErrorMessage(): string | null;
  canStart(): boolean;
  isPassStatusLoading(): boolean;
  isPassStatusIdle(): boolean;
  isPassStatusReady(): boolean;
  hasPassStatusError(): boolean;
  isAlreadyCompleted(): boolean;
  isDraftAdminPreview(): boolean;
  ctaLabel(): string;
  ctaHint(): string;
  isDeleting(): boolean;
  load(questId: string): Promise<void>;
  deleteQuest(): Promise<void>;
  reload(): Promise<void>;
  reset(): void;
}

function createNotFoundError(message = 'Quest not found') {
  return {
    graphQLErrors: [
      {
        message,
        extensions: {
          code: 'NOT_FOUND'
        }
      }
    ]
  };
}

function createGraphQlError(message: string) {
  return {
    graphQLErrors: [
      {
        message
      }
    ]
  };
}

function setupQuestCardStore(options?: {
  queryResults?: Array<Observable<unknown>>;
  mutateResult$?: Observable<unknown>;
}) {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();

  const apolloMock = {
    query: vi.fn(),
    mutate: vi.fn()
  };

  for (const result of options?.queryResults ?? []) {
    apolloMock.query.mockReturnValueOnce(result);
  }

  apolloMock.mutate.mockReturnValue(
    options?.mutateResult$ ?? of({ data: { questDelete: { id: QUEST.id } } })
  );

  TestBed.configureTestingModule({
    providers: [{ provide: Apollo, useValue: apolloMock }]
  });

  return {
    store: TestBed.inject(QuestCardStore) as QuestCardStoreUnderTest,
    apolloMock
  };
}

describe('QuestCardStore', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('loads quest details, trims quest id and derives draft-preview CTA state', async () => {
    const { store, apolloMock } = setupQuestCardStore({
      queryResults: [
        of({ data: QUEST_QUERY_RESULT }),
        of({ data: DRAFT_PREVIEW_PASS_STATUS_QUERY })
      ]
    });

    await store.load('  quest-1  ');

    expect(apolloMock.query).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        variables: { id: 'quest-1' },
        fetchPolicy: 'network-only'
      })
    );
    expect(apolloMock.query).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        variables: { id: 'quest-1' },
        fetchPolicy: 'network-only'
      })
    );
    expect(store.questId()).toBe('quest-1');
    expect(store.loadState()).toBe('ready');
    expect(store.quest()).toEqual(QUEST);
    expect(store.passStatus()).toEqual(DRAFT_PREVIEW_PASS_STATUS);
    expect(store.passStatusLoadState()).toBe('ready');
    expect(store.isPassStatusReady()).toBe(true);
    expect(store.isPassStatusIdle()).toBe(false);
    expect(store.canStart()).toBe(true);
    expect(store.isDraftAdminPreview()).toBe(true);
    expect(store.ctaLabel()).toBe('Предпросмотр');
    expect(store.ctaHint()).toContain('черновик');
  });

  it('keeps initial CTA defaults before the pass status is loaded', () => {
    const { store } = setupQuestCardStore();

    expect(store.ctaLabel()).toBe('Начать');
    expect(store.ctaHint()).toBe('Откройте квест, чтобы начать.');
    expect(store.isPassStatusIdle()).toBe(true);
    expect(store.hasPassStatusError()).toBe(false);
  });

  it('derives canStart from pass status and falls back to false without it', async () => {
    const { store } = setupQuestCardStore({
      queryResults: [
        of({ data: QUEST_QUERY_RESULT }),
        of({
          data: {
            __typename: 'Query',
            questPassStatus: {
              ...DRAFT_PREVIEW_PASS_STATUS,
              canStart: false
            }
          } satisfies QuestPassStatusQuery
        })
      ]
    });

    expect(store.canStart()).toBe(false);

    await store.load(QUEST.id);

    expect(store.passStatus()?.canStart).toBe(false);
    expect(store.canStart()).toBe(false);
  });

  it('marks quest as already completed when pass status says so', async () => {
    const { store } = setupQuestCardStore({
      queryResults: [
        of({ data: QUEST_QUERY_RESULT }),
        of({ data: ALREADY_COMPLETED_PASS_STATUS_QUERY })
      ]
    });

    expect(store.isAlreadyCompleted()).toBe(false);

    await store.load(QUEST.id);

    expect(store.passStatus()).toEqual(ALREADY_COMPLETED_PASS_STATUS);
    expect(store.canStart()).toBe(false);
    expect(store.isAlreadyCompleted()).toBe(true);
    expect(store.isDraftAdminPreview()).toBe(false);
    expect(store.ctaLabel()).toBe('Уже пройден');
    expect(store.ctaHint()).toBe('Квест уже завершён.');
  });

  it('switches to not-found state when quest query returns NOT_FOUND', async () => {
    const { store, apolloMock } = setupQuestCardStore({
      queryResults: [throwError(() => createNotFoundError())]
    });

    await store.load('quest-404');

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.questId()).toBe('quest-404');
    expect(store.quest()).toBeNull();
    expect(store.loadState()).toBe('not-found');
    expect(store.isNotFound()).toBe(true);
    expect(store.hasError()).toBe(false);
    expect(store.errorMessage()).toBeNull();
    expect(store.passStatus()).toBeNull();
    expect(store.passStatusLoadState()).toBe('idle');
    expect(store.isPassStatusReady()).toBe(false);
    expect(store.isPassStatusIdle()).toBe(true);
  });

  it('switches to error state and exposes error flag when quest query fails', async () => {
    const { store, apolloMock } = setupQuestCardStore({
      queryResults: [
        throwError(() => createGraphQlError('Сервис квестов недоступен'))
      ]
    });

    await store.load(QUEST.id);

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.questId()).toBe(QUEST.id);
    expect(store.quest()).toBeNull();
    expect(store.loadState()).toBe('error');
    expect(store.isNotFound()).toBe(false);
    expect(store.hasError()).toBe(true);
    expect(store.errorMessage()).toBe('Сервис квестов недоступен');
    expect(store.passStatus()).toBeNull();
    expect(store.passStatusLoadState()).toBe('idle');
  });

  it('switches to error state when quest id is empty after trimming', async () => {
    const { store, apolloMock } = setupQuestCardStore();

    await store.load('   ');

    expect(apolloMock.query).not.toHaveBeenCalled();
    expect(store.questId()).toBeNull();
    expect(store.quest()).toBeNull();
    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe('Не удалось открыть квест.');
    expect(store.passStatus()).toBeNull();
    expect(store.passStatusLoadState()).toBe('idle');
  });

  it('falls back to default quest error message when query returns no quest payload', async () => {
    const { store } = setupQuestCardStore({
      queryResults: [
        of({
          data: {
            __typename: 'Query',
            quest: null
          } as unknown as QuestQuery
        })
      ]
    });

    await store.load(QUEST.id);

    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe('Не удалось получить данные квеста.');
  });

  it('keeps quest data but exposes pass-status error fallback when availability lookup fails', async () => {
    const { store } = setupQuestCardStore({
      queryResults: [
        of({ data: QUEST_QUERY_RESULT }),
        throwError(() => createGraphQlError('Сервис статуса недоступен'))
      ]
    });

    await store.load(QUEST.id);

    expect(store.loadState()).toBe('ready');
    expect(store.quest()).toEqual(QUEST);
    expect(store.passStatus()).toBeNull();
    expect(store.passStatusLoadState()).toBe('error');
    expect(store.hasPassStatusError()).toBe(true);
    expect(store.passStatusErrorMessage()).toBe('Сервис статуса недоступен');
    expect(store.canStart()).toBe(false);
    expect(store.ctaLabel()).toBe('Недоступно');
    expect(store.ctaHint()).toBe('Сервис статуса недоступен');
  });

  it('falls back to default pass-status error message when query returns no payload', async () => {
    const { store } = setupQuestCardStore({
      queryResults: [
        of({ data: QUEST_QUERY_RESULT }),
        of({
          data: {
            __typename: 'Query',
            questPassStatus: null
          } as unknown as QuestPassStatusQuery
        })
      ]
    });

    await store.load(QUEST.id);

    expect(store.loadState()).toBe('ready');
    expect(store.passStatus()).toBeNull();
    expect(store.passStatusLoadState()).toBe('error');
    expect(store.passStatusErrorMessage()).toBe(
      'Не удалось получить статус прохождения.'
    );
    expect(store.ctaLabel()).toBe('Недоступно');
  });

  it('switches quest to not-found when pass-status lookup returns NOT_FOUND', async () => {
    const { store } = setupQuestCardStore({
      queryResults: [
        of({ data: QUEST_QUERY_RESULT }),
        throwError(() => createNotFoundError('Quest availability not found'))
      ]
    });

    await store.load(QUEST.id);

    expect(store.questId()).toBe(QUEST.id);
    expect(store.quest()).toBeNull();
    expect(store.loadState()).toBe('not-found');
    expect(store.passStatus()).toBeNull();
    expect(store.passStatusLoadState()).toBe('idle');
  });

  it('exposes pass-status loading flag while availability lookup is in progress', async () => {
    const passStatusSubject = new Subject<{
      data: QuestPassStatusQuery;
    }>();
    const { store } = setupQuestCardStore({
      queryResults: [of({ data: QUEST_QUERY_RESULT }), passStatusSubject]
    });

    expect(store.loadState()).toBe('idle');
    expect(store.isIdle()).toBe(true);
    expect(store.isReady()).toBe(false);

    const loadPromise = store.load(QUEST.id);

    expect(store.loadState()).toBe('loading');
    expect(store.isLoading()).toBe(true);

    await Promise.resolve();

    expect(store.loadState()).toBe('ready');
    expect(store.isReady()).toBe(true);
    expect(store.isLoading()).toBe(false);
    expect(store.isIdle()).toBe(false);
    expect(store.quest()).toEqual(QUEST);
    expect(store.passStatus()).toBeNull();
    expect(store.passStatusLoadState()).toBe('loading');
    expect(store.hasPassStatusError()).toBe(false);
    expect(store.isPassStatusLoading()).toBe(true);
    expect(store.ctaLabel()).toBe('Проверяем…');
    expect(store.ctaHint()).toBe('Проверяем, можно ли начать.');

    passStatusSubject.next({ data: DRAFT_PREVIEW_PASS_STATUS_QUERY });
    passStatusSubject.complete();

    await loadPromise;

    expect(store.passStatusLoadState()).toBe('ready');
    expect(store.isPassStatusLoading()).toBe(false);
  });

  it('deletes loaded quest and clears pending delete state after success', async () => {
    const { store, apolloMock } = setupQuestCardStore({
      queryResults: [
        of({ data: QUEST_QUERY_RESULT }),
        of({ data: DRAFT_PREVIEW_PASS_STATUS_QUERY })
      ],
      mutateResult$: of({ data: { questDelete: { id: QUEST.id } } })
    });

    await store.load(QUEST.id);

    const deletePromise = store.deleteQuest();

    expect(store.pendingDeleteQuestId()).toBe(QUEST.id);
    expect(store.isDeleting()).toBe(true);

    await deletePromise;

    expect(apolloMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          id: QUEST.id
        }
      })
    );
    expect(store.pendingDeleteQuestId()).toBeNull();
    expect(store.isDeleting()).toBe(false);
  });

  it('does not delete quest when nothing is loaded', async () => {
    const { store, apolloMock } = setupQuestCardStore();

    await store.deleteQuest();

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(store.pendingDeleteQuestId()).toBeNull();
    expect(store.isDeleting()).toBe(false);
  });

  it('ignores repeated delete while deletion is already in progress', async () => {
    const deleteSubject = new Subject<{
      data: { questDelete: { id: string } };
    }>();
    const { store, apolloMock } = setupQuestCardStore({
      queryResults: [
        of({ data: QUEST_QUERY_RESULT }),
        of({ data: DRAFT_PREVIEW_PASS_STATUS_QUERY })
      ],
      mutateResult$: deleteSubject
    });

    await store.load(QUEST.id);

    const firstDeletePromise = store.deleteQuest();
    const secondDeletePromise = store.deleteQuest();

    expect(apolloMock.mutate).toHaveBeenCalledTimes(1);
    expect(store.pendingDeleteQuestId()).toBe(QUEST.id);

    deleteSubject.next({ data: { questDelete: { id: QUEST.id } } });
    deleteSubject.complete();

    await Promise.all([firstDeletePromise, secondDeletePromise]);

    expect(store.pendingDeleteQuestId()).toBeNull();
  });

  it('does not delete quest while the card is still loading', async () => {
    const questSubject = new Subject<{ data: QuestQuery }>();
    const { store, apolloMock } = setupQuestCardStore({
      queryResults: [questSubject]
    });

    const loadPromise = store.load(QUEST.id);

    expect(store.isLoading()).toBe(true);

    await store.deleteQuest();

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(store.pendingDeleteQuestId()).toBeNull();
    expect(store.isDeleting()).toBe(false);

    questSubject.next({ data: QUEST_QUERY_RESULT });
    questSubject.complete();

    await loadPromise;
  });

  it('rethrows delete error message and still clears pending delete state', async () => {
    const { store } = setupQuestCardStore({
      queryResults: [
        of({ data: QUEST_QUERY_RESULT }),
        of({ data: DRAFT_PREVIEW_PASS_STATUS_QUERY })
      ],
      mutateResult$: throwError(() =>
        createGraphQlError('Удаление запрещено политикой доступа')
      )
    });

    await store.load(QUEST.id);

    await expect(store.deleteQuest()).rejects.toThrow(
      'Удаление запрещено политикой доступа'
    );
    expect(store.pendingDeleteQuestId()).toBeNull();
    expect(store.isDeleting()).toBe(false);
  });

  it('reloads the current quest and resets the store state on demand', async () => {
    const passStatusSubject = new Subject<{ data: QuestPassStatusQuery }>();
    const { store, apolloMock } = setupQuestCardStore({
      queryResults: [
        of({ data: QUEST_QUERY_RESULT }),
        of({ data: DRAFT_PREVIEW_PASS_STATUS_QUERY }),
        of({ data: QUEST_QUERY_RESULT }),
        passStatusSubject
      ]
    });

    await store.load(QUEST.id);
    expect(apolloMock.query).toHaveBeenCalledTimes(2);

    const reloadPromise = store.reload();

    await Promise.resolve();

    expect(apolloMock.query).toHaveBeenCalledTimes(4);
    expect(store.quest()).toEqual(QUEST);
    expect(store.passStatusLoadState()).toBe('loading');

    store.reset();

    expect(store.questId()).toBeNull();
    expect(store.quest()).toBeNull();
    expect(store.loadState()).toBe('idle');
    expect(store.errorMessage()).toBeNull();
    expect(store.passStatus()).toBeNull();
    expect(store.passStatusLoadState()).toBe('idle');
    expect(store.passStatusErrorMessage()).toBeNull();
    expect(store.ctaLabel()).toBe('Начать');
    expect(store.ctaHint()).toBe('Откройте квест, чтобы начать.');

    passStatusSubject.next({ data: DRAFT_PREVIEW_PASS_STATUS_QUERY });
    passStatusSubject.complete();

    await reloadPromise;

    expect(store.questId()).toBeNull();
    expect(store.passStatus()).toBeNull();
  });

  it('does nothing on reload when no quest id is loaded', async () => {
    const { store, apolloMock } = setupQuestCardStore();

    await store.reload();

    expect(apolloMock.query).not.toHaveBeenCalled();
    expect(store.loadState()).toBe('idle');
  });

  it('cancels an in-flight quest load when reset is called before the query resolves', async () => {
    const questSubject = new Subject<{ data: QuestQuery }>();
    const { store } = setupQuestCardStore({
      queryResults: [questSubject]
    });

    const loadPromise = store.load(QUEST.id);

    expect(store.questId()).toBe(QUEST.id);
    expect(store.loadState()).toBe('loading');

    store.reset();

    expect(store.questId()).toBeNull();
    expect(store.quest()).toBeNull();
    expect(store.loadState()).toBe('idle');
    expect(store.passStatus()).toBeNull();
    expect(store.passStatusLoadState()).toBe('idle');

    questSubject.next({ data: QUEST_QUERY_RESULT });
    questSubject.complete();

    await loadPromise;

    expect(store.questId()).toBeNull();
    expect(store.quest()).toBeNull();
    expect(store.loadState()).toBe('idle');
    expect(store.passStatus()).toBeNull();
    expect(store.passStatusLoadState()).toBe('idle');
  });

  it('keeps the latest load result when an earlier quest request resolves later', async () => {
    const firstQuestSubject = new Subject<{ data: QuestQuery }>();
    const { store } = setupQuestCardStore({
      queryResults: [
        firstQuestSubject,
        of({ data: SECOND_QUEST_QUERY_RESULT }),
        of({ data: AVAILABLE_PASS_STATUS_QUERY })
      ]
    });

    const firstLoadPromise = store.load(QUEST.id);
    const secondLoadPromise = store.load(SECOND_QUEST.id);

    await secondLoadPromise;

    firstQuestSubject.next({ data: QUEST_QUERY_RESULT });
    firstQuestSubject.complete();
    await firstLoadPromise;

    expect(store.questId()).toBe(SECOND_QUEST.id);
    expect(store.quest()).toEqual(SECOND_QUEST);
    expect(store.passStatus()).toEqual(AVAILABLE_PASS_STATUS);
    expect(store.loadState()).toBe('ready');
    expect(store.ctaLabel()).toBe('Начать');
    expect(store.ctaHint()).toBe('Можно начинать.');
  });

  it('ignores stale quest errors after a newer load succeeds', async () => {
    const firstQuestSubject = new Subject<{ data: QuestQuery }>();
    const { store } = setupQuestCardStore({
      queryResults: [
        firstQuestSubject,
        of({ data: SECOND_QUEST_QUERY_RESULT }),
        of({ data: AVAILABLE_PASS_STATUS_QUERY })
      ]
    });

    const firstLoadPromise = store.load(QUEST.id);
    await store.load(SECOND_QUEST.id);

    firstQuestSubject.error(createGraphQlError('Старый запрос сломался'));
    await firstLoadPromise;

    expect(store.questId()).toBe(SECOND_QUEST.id);
    expect(store.quest()).toEqual(SECOND_QUEST);
    expect(store.loadState()).toBe('ready');
    expect(store.errorMessage()).toBeNull();
  });

  it('ignores stale pass-status responses after a newer load finishes', async () => {
    const firstPassStatusSubject = new Subject<{
      data: QuestPassStatusQuery;
    }>();
    const { store } = setupQuestCardStore({
      queryResults: [
        of({ data: QUEST_QUERY_RESULT }),
        firstPassStatusSubject,
        of({ data: SECOND_QUEST_QUERY_RESULT }),
        of({ data: AVAILABLE_PASS_STATUS_QUERY })
      ]
    });

    const firstLoadPromise = store.load(QUEST.id);

    await Promise.resolve();
    expect(store.quest()).toEqual(QUEST);
    expect(store.passStatusLoadState()).toBe('loading');

    await store.load(SECOND_QUEST.id);

    firstPassStatusSubject.next({ data: DRAFT_PREVIEW_PASS_STATUS_QUERY });
    firstPassStatusSubject.complete();
    await firstLoadPromise;

    expect(store.questId()).toBe(SECOND_QUEST.id);
    expect(store.quest()).toEqual(SECOND_QUEST);
    expect(store.passStatus()).toEqual(AVAILABLE_PASS_STATUS);
    expect(store.passStatusLoadState()).toBe('ready');
    expect(store.isDraftAdminPreview()).toBe(false);
  });

  it('ignores stale pass-status errors after a newer load finishes', async () => {
    const firstPassStatusSubject = new Subject<{
      data: QuestPassStatusQuery;
    }>();
    const { store } = setupQuestCardStore({
      queryResults: [
        of({ data: QUEST_QUERY_RESULT }),
        firstPassStatusSubject,
        of({ data: SECOND_QUEST_QUERY_RESULT }),
        of({ data: AVAILABLE_PASS_STATUS_QUERY })
      ]
    });

    const firstLoadPromise = store.load(QUEST.id);

    await Promise.resolve();
    await store.load(SECOND_QUEST.id);

    firstPassStatusSubject.error(
      createGraphQlError('Старый статус недоступен')
    );
    await firstLoadPromise;

    expect(store.questId()).toBe(SECOND_QUEST.id);
    expect(store.quest()).toEqual(SECOND_QUEST);
    expect(store.passStatus()).toEqual(AVAILABLE_PASS_STATUS);
    expect(store.passStatusLoadState()).toBe('ready');
    expect(store.passStatusErrorMessage()).toBeNull();
  });

  it('ignores stale pass-status not-found responses after a newer load finishes', async () => {
    const firstPassStatusSubject = new Subject<{
      data: QuestPassStatusQuery;
    }>();
    const { store } = setupQuestCardStore({
      queryResults: [
        of({ data: QUEST_QUERY_RESULT }),
        firstPassStatusSubject,
        of({ data: SECOND_QUEST_QUERY_RESULT }),
        of({ data: AVAILABLE_PASS_STATUS_QUERY })
      ]
    });

    const firstLoadPromise = store.load(QUEST.id);

    await Promise.resolve();
    await store.load(SECOND_QUEST.id);

    firstPassStatusSubject.error(
      createNotFoundError('Старый статус прохождения больше недоступен')
    );
    await firstLoadPromise;

    expect(store.questId()).toBe(SECOND_QUEST.id);
    expect(store.quest()).toEqual(SECOND_QUEST);
    expect(store.loadState()).toBe('ready');
    expect(store.passStatus()).toEqual(AVAILABLE_PASS_STATUS);
    expect(store.passStatusLoadState()).toBe('ready');
    expect(store.passStatusErrorMessage()).toBeNull();
  });
});
