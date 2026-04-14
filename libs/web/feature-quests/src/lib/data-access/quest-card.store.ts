import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState
} from '@ngrx/signals';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';

import {
  QuestDeleteDocument,
  QuestDocument,
  QuestPassAvailabilityStatus,
  QuestPassStatusDocument,
  type QuestPassStatusQuery,
  type QuestQuery
} from '@quest-app/web-data-access-gql';

import {
  isNotFoundGraphQlError,
  toGraphQlErrorMessage
} from '../util/apollo-error.utils';

export type LoadState = 'idle' | 'loading' | 'ready' | 'not-found' | 'error';
export type PassStatusLoadState = 'idle' | 'loading' | 'ready' | 'error';

export interface QuestCardStoreState {
  questId: string | null;
  quest: QuestQuery['quest'] | null;
  loadState: LoadState;
  errorMessage: string | null;
  pendingDeleteQuestId: string | null;
  passStatus: QuestPassStatusQuery['questPassStatus'] | null;
  passStatusLoadState: PassStatusLoadState;
  passStatusErrorMessage: string | null;
}

const initialState: QuestCardStoreState = {
  questId: null,
  quest: null,
  loadState: 'idle',
  errorMessage: null,
  pendingDeleteQuestId: null,
  passStatus: null,
  passStatusLoadState: 'idle',
  passStatusErrorMessage: null
};

export const QuestCardStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    isIdle: computed(() => store.loadState() === 'idle'),
    isLoading: computed(() => store.loadState() === 'loading'),
    isReady: computed(() => store.loadState() === 'ready'),
    isNotFound: computed(() => store.loadState() === 'not-found'),
    hasError: computed(() => store.loadState() === 'error'),
    isDeleting: computed(() => store.pendingDeleteQuestId() !== null),
    isPassStatusIdle: computed(() => store.passStatusLoadState() === 'idle'),
    isPassStatusLoading: computed(
      () => store.passStatusLoadState() === 'loading'
    ),
    isPassStatusReady: computed(() => store.passStatusLoadState() === 'ready'),
    hasPassStatusError: computed(() => store.passStatusLoadState() === 'error'),
    canStart: computed(() => store.passStatus()?.canStart ?? false),
    isAlreadyCompleted: computed(
      () =>
        store.passStatus()?.status ===
        QuestPassAvailabilityStatus.AlreadyCompleted
    ),
    isDraftAdminPreview: computed(
      () =>
        store.passStatus()?.status ===
        QuestPassAvailabilityStatus.DraftAdminPreview
    ),
    ctaLabel: computed(() => {
      if (store.passStatusLoadState() === 'loading') {
        return 'Проверяем…';
      }

      if (store.passStatusLoadState() === 'error') {
        return 'Недоступно';
      }

      switch (store.passStatus()?.status) {
        case QuestPassAvailabilityStatus.Available:
          return 'Начать';
        case QuestPassAvailabilityStatus.DraftAdminPreview:
          return 'Предпросмотр';
        case QuestPassAvailabilityStatus.AlreadyCompleted:
          return 'Уже пройден';
        default:
          return 'Начать';
      }
    }),
    ctaHint: computed(() => {
      if (store.passStatusLoadState() === 'loading') {
        return 'Проверяем, можно ли начать.';
      }

      if (store.passStatusLoadState() === 'error') {
        return (
          store.passStatusErrorMessage() ??
          'Не удалось проверить доступность. Попробуйте ещё раз.'
        );
      }

      switch (store.passStatus()?.status) {
        case QuestPassAvailabilityStatus.Available:
          return 'Можно начинать.';
        case QuestPassAvailabilityStatus.DraftAdminPreview:
          return 'Это черновик. Его можно открыть для просмотра, но результат не сохранится.';
        case QuestPassAvailabilityStatus.AlreadyCompleted:
          return 'Квест уже завершён.';
        default:
          return 'Откройте квест, чтобы начать.';
      }
    })
  })),
  withMethods((store, apollo = inject(Apollo)) => {
    let requestToken = 0;

    const loadPassStatus = async (
      questId: string,
      currentRequestToken: number
    ): Promise<void> => {
      patchState(store, {
        passStatus: null,
        passStatusLoadState: 'loading',
        passStatusErrorMessage: null
      });

      try {
        const result = await firstValueFrom(
          apollo.query({
            query: QuestPassStatusDocument,
            variables: {
              id: questId
            },
            fetchPolicy: 'network-only'
          })
        );

        if (currentRequestToken !== requestToken) {
          return;
        }

        const passStatus = result.data?.questPassStatus;

        if (!passStatus) {
          throw new Error('Не удалось получить статус прохождения.');
        }

        patchState(store, {
          passStatus,
          passStatusLoadState: 'ready',
          passStatusErrorMessage: null
        });
      } catch (error) {
        if (currentRequestToken !== requestToken) {
          return;
        }

        if (isNotFoundGraphQlError(error)) {
          patchState(store, {
            questId,
            quest: null,
            loadState: 'not-found',
            errorMessage: null,
            passStatus: null,
            passStatusLoadState: 'idle',
            passStatusErrorMessage: null
          });
          return;
        }

        patchState(store, {
          passStatus: null,
          passStatusLoadState: 'error',
          passStatusErrorMessage: toGraphQlErrorMessage(
            error,
            'Не удалось проверить доступность квеста.'
          )
        });
      }
    };

    const load = async (questId: string): Promise<void> => {
      const normalizedQuestId = questId.trim();

      if (!normalizedQuestId) {
        requestToken += 1;
        patchState(store, {
          questId: null,
          quest: null,
          loadState: 'error',
          errorMessage: 'Не удалось открыть квест.',
          pendingDeleteQuestId: null,
          passStatus: null,
          passStatusLoadState: 'idle',
          passStatusErrorMessage: null
        });
        return;
      }

      const currentRequestToken = ++requestToken;

      patchState(store, {
        questId: normalizedQuestId,
        quest: null,
        loadState: 'loading',
        errorMessage: null,
        pendingDeleteQuestId: null,
        passStatus: null,
        passStatusLoadState: 'idle',
        passStatusErrorMessage: null
      });

      try {
        const result = await firstValueFrom(
          apollo.query({
            query: QuestDocument,
            variables: {
              id: normalizedQuestId
            },
            fetchPolicy: 'network-only'
          })
        );

        if (currentRequestToken !== requestToken) {
          return;
        }

        const quest = result.data?.quest;

        if (!quest) {
          throw new Error('Не удалось получить данные квеста.');
        }

        patchState(store, {
          questId: normalizedQuestId,
          quest,
          loadState: 'ready',
          errorMessage: null,
          pendingDeleteQuestId: null,
          passStatus: null,
          passStatusLoadState: 'idle',
          passStatusErrorMessage: null
        });

        await loadPassStatus(normalizedQuestId, currentRequestToken);
      } catch (error) {
        if (currentRequestToken !== requestToken) {
          return;
        }

        if (isNotFoundGraphQlError(error)) {
          patchState(store, {
            questId: normalizedQuestId,
            quest: null,
            loadState: 'not-found',
            errorMessage: null,
            pendingDeleteQuestId: null,
            passStatus: null,
            passStatusLoadState: 'idle',
            passStatusErrorMessage: null
          });
          return;
        }

        patchState(store, {
          questId: normalizedQuestId,
          quest: null,
          loadState: 'error',
          errorMessage: toGraphQlErrorMessage(
            error,
            'Не удалось открыть квест.'
          ),
          pendingDeleteQuestId: null,
          passStatus: null,
          passStatusLoadState: 'idle',
          passStatusErrorMessage: null
        });
      }
    };

    return {
      load,
      async deleteQuest(): Promise<void> {
        const quest = store.quest();

        if (!quest || store.isLoading() || store.isDeleting()) {
          return;
        }

        patchState(store, {
          pendingDeleteQuestId: quest.id
        });

        try {
          await firstValueFrom(
            apollo.mutate({
              mutation: QuestDeleteDocument,
              variables: {
                id: quest.id
              }
            })
          );
        } catch (error) {
          throw new Error(
            toGraphQlErrorMessage(
              error,
              'Не удалось удалить квест. Попробуйте ещё раз.'
            )
          );
        } finally {
          patchState(store, {
            pendingDeleteQuestId: null
          });
        }
      },
      async reload(): Promise<void> {
        const questId = store.questId();

        if (!questId) {
          return;
        }

        await load(questId);
      },
      reset(): void {
        requestToken += 1;
        patchState(store, initialState);
      }
    };
  })
);
