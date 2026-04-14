import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginatorModule, type PageEvent } from '@angular/material/paginator';
import { RouterLink } from '@angular/router';

import {
  type QuestResultArchiveListItemFragment,
  QuestResultArchiveListItemFragmentDoc,
  QuestResultArchiveOrderField,
  SortOrder,
  useFragment
} from '@quest-app/web-data-access-gql';
import {
  QaCardComponent,
  QaEmptyStateComponent,
  QaErrorBlockComponent,
  QaListControlsPanelComponent,
  QaLoadingBlockComponent,
  QaPageHeaderComponent
} from '@quest-app/web-ui';

import { ArchiveStore } from '../../data-access/archive.store';

type SortingValue =
  | 'archivedAt:desc'
  | 'archivedAt:asc'
  | 'completedAt:desc'
  | 'completedAt:asc'
  | 'score:desc'
  | 'score:asc'
  | 'id:desc'
  | 'id:asc';

type SummaryItem = {
  key:
    | 'userNameContains'
    | 'questTitleContains'
    | 'archivedByUserNameContains'
    | 'reason'
    | 'sorting';
  label: string;
  value: string;
};

type ArchiveItem = QuestResultArchiveListItemFragment;

@Component({
  selector: 'qa-archive',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatPaginatorModule,
    QaCardComponent,
    QaEmptyStateComponent,
    QaErrorBlockComponent,
    QaListControlsPanelComponent,
    QaLoadingBlockComponent,
    QaPageHeaderComponent
  ],
  templateUrl: './archive.html',
  styleUrl: './archive.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Archive {
  protected readonly store = inject(ArchiveStore);

  protected readonly controlsExpanded = signal(false);

  protected readonly pageSizeOptions = [5, 10, 20, 50] as const;

  protected readonly items = computed<readonly ArchiveItem[]>(() =>
    useFragment(QuestResultArchiveListItemFragmentDoc, this.store.items())
  );

  protected readonly sortingValue = computed<SortingValue>(() => {
    const view = this.store.view();

    switch (view.orderField) {
      case QuestResultArchiveOrderField.CompletedAt:
        return view.orderDirection === SortOrder.Asc
          ? 'completedAt:asc'
          : 'completedAt:desc';
      case QuestResultArchiveOrderField.Score:
        return view.orderDirection === SortOrder.Asc
          ? 'score:asc'
          : 'score:desc';
      case QuestResultArchiveOrderField.Id:
        return view.orderDirection === SortOrder.Asc ? 'id:asc' : 'id:desc';
      default:
        return view.orderDirection === SortOrder.Asc
          ? 'archivedAt:asc'
          : 'archivedAt:desc';
    }
  });

  protected readonly hasCustomAppliedControls = computed(() => {
    const view = this.store.effectiveAppliedView();

    return (
      view.userNameContains.trim().length > 0 ||
      view.questTitleContains.trim().length > 0 ||
      view.archivedByUserNameContains.trim().length > 0 ||
      view.reasonContains.trim().length > 0 ||
      view.orderField !== QuestResultArchiveOrderField.ArchivedAt ||
      view.orderDirection !== SortOrder.Desc
    );
  });

  protected readonly highlightActiveControlsLabel = computed(() => {
    const view = this.store.effectiveAppliedView();
    const parts: string[] = [];

    if (view.userNameContains.trim().length > 0) {
      parts.push(`Пользователь: ${view.userNameContains.trim()}`);
    }

    if (view.questTitleContains.trim().length > 0) {
      parts.push(`Квест: ${view.questTitleContains.trim()}`);
    }

    if (view.archivedByUserNameContains.trim().length > 0) {
      parts.push(`Архивировал: ${view.archivedByUserNameContains.trim()}`);
    }

    if (view.reasonContains.trim().length > 0) {
      parts.push(`Причина: ${view.reasonContains.trim()}`);
    }

    if (
      view.orderField !== QuestResultArchiveOrderField.ArchivedAt ||
      view.orderDirection !== SortOrder.Desc
    ) {
      parts.push(
        `Сортировка: ${this.getSortingLabel(view.orderField, view.orderDirection)}`
      );
    }

    return parts.length > 0
      ? `Активные параметры: ${parts.join('; ')}`
      : 'Используются параметры по умолчанию';
  });

  protected readonly summaryItems = computed<SummaryItem[]>(() => {
    const view = this.store.effectiveAppliedView();

    return [
      {
        key: 'userNameContains',
        label: 'Пользователь',
        value: view.userNameContains.trim() || 'Все'
      },
      {
        key: 'questTitleContains',
        label: 'Квест',
        value: view.questTitleContains.trim() || 'Все'
      },
      {
        key: 'archivedByUserNameContains',
        label: 'Архивировал',
        value: view.archivedByUserNameContains.trim() || 'Все'
      },
      {
        key: 'reason',
        label: 'Причина',
        value: view.reasonContains.trim() || 'Все'
      },
      {
        key: 'sorting',
        label: 'Сортировка',
        value: this.getSortingLabel(view.orderField, view.orderDirection)
      }
    ];
  });

  constructor() {
    void this.store.load();
  }

  protected onUserNameInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.store.setUserNameFilter(target?.value ?? '');
  }

  protected onQuestTitleInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.store.setQuestTitleFilter(target?.value ?? '');
  }

  protected onArchivedByUserNameInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.store.setArchivedByUserNameFilter(target?.value ?? '');
  }

  protected onReasonInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.store.setReasonFilter(target?.value ?? '');
  }

  protected onFilterKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter') {
      return;
    }

    event.preventDefault();
    void this.store.applyView();
  }

  protected onSortingChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    const value = target?.value as SortingValue | undefined;

    switch (value) {
      case 'archivedAt:asc':
        this.store.setSorting(
          QuestResultArchiveOrderField.ArchivedAt,
          SortOrder.Asc
        );
        break;
      case 'completedAt:desc':
        this.store.setSorting(
          QuestResultArchiveOrderField.CompletedAt,
          SortOrder.Desc
        );
        break;
      case 'completedAt:asc':
        this.store.setSorting(
          QuestResultArchiveOrderField.CompletedAt,
          SortOrder.Asc
        );
        break;
      case 'score:desc':
        this.store.setSorting(
          QuestResultArchiveOrderField.Score,
          SortOrder.Desc
        );
        break;
      case 'score:asc':
        this.store.setSorting(
          QuestResultArchiveOrderField.Score,
          SortOrder.Asc
        );
        break;
      case 'id:desc':
        this.store.setSorting(QuestResultArchiveOrderField.Id, SortOrder.Desc);
        break;
      case 'id:asc':
        this.store.setSorting(QuestResultArchiveOrderField.Id, SortOrder.Asc);
        break;
      default:
        this.store.setSorting(
          QuestResultArchiveOrderField.ArchivedAt,
          SortOrder.Desc
        );
        break;
    }
  }

  protected async onControlsExpandedChange(
    nextExpanded: boolean
  ): Promise<void> {
    this.controlsExpanded.set(nextExpanded);

    if (!nextExpanded && this.store.isDirty()) {
      await this.store.applyView();
    }
  }

  protected applyView(): void {
    void this.store.applyView();
  }

  protected refresh(): void {
    void this.store.refresh();
  }

  protected resetView(): void {
    this.controlsExpanded.set(false);
    void this.store.resetView();
  }

  protected onPageChange(event: PageEvent): void {
    const currentView = this.store.effectiveAppliedView();

    if (event.pageSize !== currentView.pageSize) {
      void this.store.setPageSize(event.pageSize);
      return;
    }

    if (event.pageIndex !== currentView.pageIndex) {
      void this.store.setPageIndex(event.pageIndex);
    }
  }

  protected archivedByLabel(item: ArchiveItem): string {
    return item.archivedBy?.userName ?? 'Система';
  }

  protected reasonLabel(item: ArchiveItem): string {
    return item.reason?.trim() || 'Причина не указана';
  }

  private getSortingLabel(
    field: QuestResultArchiveOrderField,
    direction: SortOrder
  ): string {
    switch (field) {
      case QuestResultArchiveOrderField.CompletedAt:
        return direction === SortOrder.Asc
          ? 'Дата выполнения: сначала старые'
          : 'Дата выполнения: сначала новые';
      case QuestResultArchiveOrderField.Score:
        return direction === SortOrder.Asc
          ? 'Баллы: по возрастанию'
          : 'Баллы: по убыванию';
      case QuestResultArchiveOrderField.Id:
        return direction === SortOrder.Asc ? 'Код: ↑' : 'Код: ↓';
      default:
        return direction === SortOrder.Asc
          ? 'Дата архивации: сначала старые'
          : 'Дата архивации: сначала новые';
    }
  }
}