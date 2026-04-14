import { DatePipe, DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginatorModule, type PageEvent } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';

import {
  QUEST_RESULT_ARCHIVE_CREATE_MUTATION,
  type QuestResultArchiveCreateMutation,
  type QuestResultArchiveCreateMutationVariables,
  QuestResultOrderField,
  SortOrder
} from '@quest-app/web-data-access-gql';
import {
  QaCardComponent,
  QaErrorBlockComponent,
  QaListControlsPanelComponent,
  QaLoadingBlockComponent,
  QaNotFoundBlockComponent,
  QaPageHeaderComponent,
  QaResultArchiveDialogComponent,
  QaResultCardComponent,
  QaToastService,
  type ResultArchiveDialogData,
  type ResultArchiveDialogResult
} from '@quest-app/web-ui';
import { AuthSessionService } from '@quest-app/web-util-auth';

import {
  QuestResultsStore,
  type QuestResultsPageItem
} from '../../data-access/quest-results.store';
import { QuestCardStore } from '../../data-access/quest-card.store';
import {
  QuestDeleteDialogComponent,
  type QuestDeleteDialogData
} from '../../ui/quest-delete-dialog/quest-delete-dialog';
import { toGraphQlErrorMessage } from '../../util/apollo-error.utils';
import { MatTooltipModule } from '@angular/material/tooltip';

type ResultSortingValue =
  | 'completedAt:desc'
  | 'completedAt:asc'
  | 'score:desc'
  | 'score:asc';

type SummaryItem = {
  key: 'sorting';
  label: string;
  value: string;
};

@Component({
  selector: 'qa-quest-card',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatTooltipModule,
    QaCardComponent,
    QaErrorBlockComponent,
    QaListControlsPanelComponent,
    QaLoadingBlockComponent,
    QaNotFoundBlockComponent,
    QaPageHeaderComponent,
    QaResultCardComponent
  ],
  templateUrl: './quest-card.html',
  styleUrl: './quest-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuestCard {
  private readonly document = inject(DOCUMENT);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly apollo = inject(Apollo);
  private readonly toast = inject(QaToastService);

  protected readonly authSession = inject(AuthSessionService);
  protected readonly store = inject(QuestCardStore);
  protected readonly resultsStore = inject(QuestResultsStore);
  protected readonly isAdmin = this.authSession.isAdmin;
  protected readonly controlsExpanded = signal(false);
  protected readonly pageSizeOptions = [5, 10, 20, 50] as const;
  protected readonly archivePendingResultId = signal<string | null>(null);
  protected readonly isArchivePending = computed(
    () => this.archivePendingResultId() !== null
  );
  protected readonly playLink = computed(() => {
    const quest = this.store.quest();

    if (!quest || quest.isDraft) {
      return null;
    }

    const path = this.router.serializeUrl(
      this.router.createUrlTree(['/quests', quest.id, 'play'])
    );
    const origin = this.document.location?.origin;

    return origin ? new URL(path, origin).toString() : path;
  });
  protected readonly questId = toSignal(
    this.route.paramMap.pipe(map((paramMap) => paramMap.get('id') ?? '')),
    {
      initialValue: this.route.snapshot.paramMap.get('id') ?? ''
    }
  );
  protected readonly resultSortingValue = computed<ResultSortingValue>(() => {
    const view = this.resultsStore.effectiveDraftView();

    if (view.orderField === QuestResultOrderField.Score) {
      return view.orderDirection === SortOrder.Asc ? 'score:asc' : 'score:desc';
    }

    return view.orderDirection === SortOrder.Asc
      ? 'completedAt:asc'
      : 'completedAt:desc';
  });
  protected readonly hasCustomAppliedControls = computed(() => {
    const view = this.resultsStore.effectiveAppliedView();

    return (
      view.orderField !== QuestResultOrderField.CompletedAt ||
      view.orderDirection !== SortOrder.Desc
    );
  });

  protected readonly highlightActiveControlsLabel = computed(() => {
    const view = this.resultsStore.effectiveAppliedView();

    if (
      view.orderField !== QuestResultOrderField.CompletedAt ||
      view.orderDirection !== SortOrder.Desc
    ) {
      return `Активные параметры: Сортировка: ${this.getSortingLabel(
        view.orderField,
        view.orderDirection
      )}`;
    }

    return 'Используются параметры по умолчанию';
  });

  protected readonly summaryItems = computed<SummaryItem[]>(() => {
    const view = this.resultsStore.effectiveAppliedView();

    return [
      {
        key: 'sorting',
        label: 'Сортировка',
        value: this.getSortingLabel(view.orderField, view.orderDirection)
      }
    ];
  });

  constructor() {
    effect(() => {
      const questId = this.questId();

      untracked(() => {
        if (!questId) {
          this.controlsExpanded.set(false);
          this.archivePendingResultId.set(null);
          this.store.reset();
          this.resultsStore.reset();
          return;
        }

        this.controlsExpanded.set(false);
        this.archivePendingResultId.set(null);
        void this.store.load(questId);
        void this.resultsStore.load(questId);
      });
    });
  }

  protected reload(): void {
    void this.store.reload();
    void this.resultsStore.reload();
  }

  protected reloadResults(): void {
    void this.resultsStore.reload();
  }

  protected onResultSortingChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    const value = target?.value as ResultSortingValue | undefined;

    switch (value) {
      case 'completedAt:asc':
        this.resultsStore.setSorting(
          QuestResultOrderField.CompletedAt,
          SortOrder.Asc
        );
        break;
      case 'score:asc':
        this.resultsStore.setSorting(QuestResultOrderField.Score, SortOrder.Asc);
        break;
      case 'score:desc':
        this.resultsStore.setSorting(QuestResultOrderField.Score, SortOrder.Desc);
        break;
      default:
        this.resultsStore.setSorting(
          QuestResultOrderField.CompletedAt,
          SortOrder.Desc
        );
        break;
    }
  }

  protected async onControlsExpandedChange(nextExpanded: boolean): Promise<void> {
    this.controlsExpanded.set(nextExpanded);

    if (!nextExpanded && this.resultsStore.isDirty()) {
      await this.resultsStore.applyView();
    }
  }

  protected applyView(): void {
    void this.resultsStore.applyView();
  }

  protected resetView(): void {
    this.controlsExpanded.set(false);
    void this.resultsStore.resetView();
  }

  protected onPageChange(event: PageEvent): void {
    const currentView = this.resultsStore.effectiveAppliedView();

    if (event.pageSize !== currentView.pageSize) {
      void this.resultsStore.setPageSize(event.pageSize);
      return;
    }

    if (event.pageIndex !== currentView.pageIndex) {
      void this.resultsStore.setPageIndex(event.pageIndex);
    }
  }

  protected async copyPlayLink(): Promise<void> {
    const playLink = this.playLink();

    if (!playLink) {
      this.toast.error('Ссылку пока нельзя скопировать.');
      return;
    }

    try {
      await this.writeToClipboard(playLink);
      this.toast.success('Ссылка скопирована.');
    } catch {
      this.toast.error('Не получилось скопировать ссылку.');
    }
  }

  protected async confirmDeleteQuest(): Promise<void> {
    const quest = this.store.quest();

    if (!quest || !this.isAdmin() || this.store.isDeleting()) {
      return;
    }

    const dialogRef = this.dialog.open<
      QuestDeleteDialogComponent,
      QuestDeleteDialogData,
      boolean | undefined
    >(QuestDeleteDialogComponent, {
      data: { title: quest.title },
      maxWidth: 'calc(100vw - 2rem)',
      panelClass: 'qa-quest-delete-dialog-panel',
      backdropClass: 'qa-quest-delete-dialog-backdrop'
    });

    const confirmed = await firstValueFrom(dialogRef.afterClosed());

    if (!confirmed) {
      return;
    }

    try {
      await this.store.deleteQuest();
      this.toast.success(`Квест «${quest.title}» удалён.`);
      await this.router.navigate(['/quests']);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Не получилось удалить квест. Попробуйте ещё раз.';

      this.toast.error(message);
    }
  }

  protected async archiveResult(result: QuestResultsPageItem): Promise<void> {
    if (!this.isAdmin() || this.isArchivePending()) {
      return;
    }

    const dialogRef = this.dialog.open<
      QaResultArchiveDialogComponent,
      ResultArchiveDialogData,
      ResultArchiveDialogResult | undefined
    >(QaResultArchiveDialogComponent, {
      width: '32rem',
      maxWidth: 'calc(100vw - 2rem)',
      data: {
        title: result.user.userName,
        subtitle: result.user.email,
        completedAt: result.completedAt,
        score: result.score
      }
    });

    const dialogResult = await firstValueFrom(dialogRef.afterClosed());

    if (!dialogResult) {
      return;
    }

    this.archivePendingResultId.set(result.id);

    try {
      const response = await firstValueFrom(
        this.apollo.mutate<
          QuestResultArchiveCreateMutation,
          QuestResultArchiveCreateMutationVariables
        >({
          mutation: QUEST_RESULT_ARCHIVE_CREATE_MUTATION,
          variables: {
            input: dialogResult.reason
              ? {
                  questResultId: result.id,
                  reason: dialogResult.reason
                }
              : {
                  questResultId: result.id
                }
          }
        })
      );

      if (!response.data?.questResultArchiveCreate) {
        throw new Error('Не удалось подтвердить перенос результата в архив.');
      }

      await this.reloadAfterArchive();
      this.toast.success(`Результат пользователя «${result.user.userName}» перенесён в архив.`);
    } catch (error) {
      this.toast.error(
        toGraphQlErrorMessage(error, 'Не получилось перенести результат в архив.')
      );
    } finally {
      this.archivePendingResultId.set(null);
    }
  }

  private async reloadAfterArchive(): Promise<void> {
    if (
      this.resultsStore.items().length <= 1 &&
      this.resultsStore.canGoPreviousPage()
    ) {
      await this.resultsStore.goToPreviousPage();
      return;
    }

    await this.resultsStore.reload();
  }


  private async writeToClipboard(value: string): Promise<void> {
    const defaultView = this.document.defaultView;
    const clipboard = defaultView?.navigator?.clipboard;

    if (clipboard?.writeText) {
      await clipboard.writeText(value);
      return;
    }

    const textArea = this.document.createElement('textarea');
    textArea.value = value;
    textArea.setAttribute('readonly', 'true');
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    textArea.style.pointerEvents = 'none';

    this.document.body.append(textArea);
    textArea.focus();
    textArea.select();

    const isCopied = this.document.execCommand('copy');
    textArea.remove();

    if (!isCopied) {
      throw new Error('Copy command failed');
    }
  }

  private getSortingLabel(
    orderField: QuestResultOrderField,
    orderDirection: SortOrder
  ): string {
    if (orderField === QuestResultOrderField.Score) {
      return orderDirection === SortOrder.Asc
        ? 'Баллы: меньше → больше'
        : 'Баллы: больше → меньше';
    }

    return orderDirection === SortOrder.Asc
      ? 'По дате выполнения: сначала старые'
      : 'По дате выполнения: сначала новые';
  }
}
