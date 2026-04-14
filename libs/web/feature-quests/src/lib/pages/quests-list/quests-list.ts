import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, type PageEvent } from '@angular/material/paginator';
import { RouterLink } from '@angular/router';

import { QuestOrderField, SortOrder } from '@quest-app/web-data-access-gql';
import {
  QaCardComponent,
  QaEmptyStateComponent,
  QaErrorBlockComponent,
  QaListControlsPanelComponent,
  QaLoadingBlockComponent,
  QaPageHeaderComponent
} from '@quest-app/web-ui';

import {
  QuestsListStore,
  type QuestsListViewState
} from '../../data-access/quests-list.store';

type SortingValue =
  | 'createdAt:desc'
  | 'createdAt:asc'
  | 'title:asc'
  | 'title:desc';

type DraftFilterValue = 'all' | 'published' | 'draft';

type SummaryItem = {
  key: 'search' | 'sorting' | 'status';
  label: string;
  value: string;
};

@Component({
  selector: 'qa-quests-list',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    QaCardComponent,
    QaEmptyStateComponent,
    QaErrorBlockComponent,
    QaListControlsPanelComponent,
    QaLoadingBlockComponent,
    QaPageHeaderComponent
  ],
  templateUrl: './quests-list.html',
  styleUrl: './quests-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuestsList {
  protected readonly store = inject(QuestsListStore);

  protected readonly controlsExpanded = signal(false);

  protected readonly pageSizeOptions = [6, 12, 24, 48] as const;

  protected readonly sortingValue = computed<SortingValue>(() => {
    const view = this.store.view();

    if (view.orderField === QuestOrderField.Title) {
      return view.orderDirection === SortOrder.Asc ? 'title:asc' : 'title:desc';
    }

    return view.orderDirection === SortOrder.Asc
      ? 'createdAt:asc'
      : 'createdAt:desc';
  });

  protected readonly draftFilterValue = computed<DraftFilterValue>(() => {
    const isDraft = this.store.view().isDraft;

    if (isDraft === true) {
      return 'draft';
    }

    if (isDraft === false) {
      return 'published';
    }

    return 'all';
  });

  protected readonly hasCustomAppliedControls = computed(() => {
    const view = this.store.effectiveAppliedView();

    return (
      view.titleContains.trim().length > 0 ||
      view.isDraft !== null ||
      view.orderField !== QuestOrderField.CreatedAt ||
      view.orderDirection !== SortOrder.Desc
    );
  });

  protected readonly highlightActiveControlsLabel = computed(() => {
    const view = this.store.effectiveAppliedView();
    const parts: string[] = [];

    if (view.titleContains.trim().length > 0) {
      parts.push(`Поиск: ${view.titleContains.trim()}`);
    }

    if (this.store.isAdmin() && view.isDraft !== null) {
      parts.push(`Статус: ${this.getDraftFilterLabel(view)}`);
    }

    if (
      view.orderField !== QuestOrderField.CreatedAt ||
      view.orderDirection !== SortOrder.Desc
    ) {
      parts.push(
        `Сортировка: ${this.getSortingLabel({
          field: view.orderField,
          direction: view.orderDirection
        })}`
      );
    }

    return parts.length > 0
      ? `Активные параметры: ${parts.join('; ')}`
      : 'Используются параметры по умолчанию';
  });

  protected readonly summaryItems = computed<SummaryItem[]>(() => {
    const view = this.store.effectiveAppliedView();
    const items: SummaryItem[] = [
      {
        key: 'search',
        label: 'Поиск',
        value: view.titleContains.trim() || 'Все квесты'
      },
      {
        key: 'sorting',
        label: 'Сортировка',
        value: this.getSortingLabel({
          field: view.orderField,
          direction: view.orderDirection
        })
      }
    ];

    if (this.store.isAdmin()) {
      items.push({
        key: 'status',
        label: 'Статус',
        value: this.getDraftFilterLabel(view)
      });
    }

    return items;
  });

  protected readonly subtitle = computed(() =>
    this.store.isAdmin()
      ? 'Управляйте опубликованными квестами и черновиками.'
      : 'Выберите квест для просмотра и прохождения.'
  );

  constructor() {
    void this.store.load();
  }

  protected onTitleInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.store.setTitleFilter(target?.value ?? '');
  }

  protected onTitleKeydown(event: KeyboardEvent): void {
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
      case 'createdAt:asc':
        this.store.setSorting(QuestOrderField.CreatedAt, SortOrder.Asc);
        break;
      case 'title:asc':
        this.store.setSorting(QuestOrderField.Title, SortOrder.Asc);
        break;
      case 'title:desc':
        this.store.setSorting(QuestOrderField.Title, SortOrder.Desc);
        break;
      default:
        this.store.setSorting(QuestOrderField.CreatedAt, SortOrder.Desc);
        break;
    }
  }

  protected onDraftFilterChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    const value = target?.value as DraftFilterValue | undefined;

    switch (value) {
      case 'published':
        this.store.setDraftFilter(false);
        break;
      case 'draft':
        this.store.setDraftFilter(true);
        break;
      default:
        this.store.setDraftFilter(null);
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

  protected selectQuest(questId: string): void {
    this.store.selectQuest(questId);
  }

  protected onPageChange(event: PageEvent): void {
    const currentView = this.store.appliedView();

    if (event.pageSize !== currentView.pageSize) {
      void this.store.setPageSize(event.pageSize);
      return;
    }

    if (event.pageIndex !== currentView.pageIndex) {
      void this.store.setPageIndex(event.pageIndex);
    }
  }

  private getSortingLabel(orderBy: {
    field: QuestOrderField;
    direction: SortOrder;
  }): string {
    if (orderBy.field === QuestOrderField.Title) {
      return orderBy.direction === SortOrder.Asc
        ? 'По названию: А → Я'
        : 'По названию: Я → А';
    }

    return orderBy.direction === SortOrder.Asc
      ? 'Сначала старые'
      : 'Сначала новые';
  }

  private getDraftFilterLabel(view: QuestsListViewState): string {
    if (view.isDraft === true) {
      return 'Только черновики';
    }

    if (view.isDraft === false) {
      return 'Только опубликованные';
    }

    return 'Все';
  }
}
