import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { SortOrder } from '@quest-app/web-data-access-gql';
import {
  QaCardComponent,
  QaEmptyStateComponent,
  QaErrorBlockComponent,
  QaListControlsPanelComponent,
  QaLoadingBlockComponent,
  QaPageHeaderComponent,
  QaResultCardComponent
} from '@quest-app/web-ui';
import { AuthSessionService } from '@quest-app/web-util-auth';

import { ProfileResultsStore } from '../../data-access/profile-results.store';

type SortingValue =
  | 'completedAt:desc'
  | 'completedAt:asc'
  | 'questTitle:asc'
  | 'questTitle:desc';

type SummaryItem = {
  key: 'quest' | 'sorting';
  label: string;
  value: string;
};

type QuestFilterOption = {
  id: string;
  title: string;
};

@Component({
  selector: 'qa-profile',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    QaCardComponent,
    QaEmptyStateComponent,
    QaErrorBlockComponent,
    QaListControlsPanelComponent,
    QaLoadingBlockComponent,
    QaPageHeaderComponent,
    QaResultCardComponent
  ],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Profile {
  protected readonly authSession = inject(AuthSessionService);
  protected readonly profileResultsStore = inject(ProfileResultsStore);

  protected readonly controlsExpanded = signal(false);

  protected readonly me = this.authSession.me;
  protected readonly roleLabel = computed(() =>
    this.authSession.role() === 'ADMIN' ? 'Администратор' : 'Пользователь'
  );
  protected readonly sortingValue = computed<SortingValue>(() => {
    const view = this.profileResultsStore.view();

    if (view.sortField === 'questTitle') {
      return view.sortDirection === SortOrder.Asc
        ? 'questTitle:asc'
        : 'questTitle:desc';
    }

    return view.sortDirection === SortOrder.Asc
      ? 'completedAt:asc'
      : 'completedAt:desc';
  });
  protected readonly questFilterOptions = computed<QuestFilterOption[]>(() => {
    const selectedQuestId = this.profileResultsStore.view().questId;
    const selectedQuestTitle = this.profileResultsStore.selectedQuestTitle();
    const options = this.profileResultsStore.questOptions();

    if (!selectedQuestId) {
      return options;
    }

    if (options.some((option) => option.id === selectedQuestId)) {
      return options;
    }

    return [
      {
        id: selectedQuestId,
        title: selectedQuestTitle ?? 'Выбранный квест'
      },
      ...options
    ];
  });
  protected readonly hasCustomAppliedControls = computed(() => {
    const view = this.profileResultsStore.effectiveAppliedView();

    return (
      view.questId !== null ||
      view.sortField !== 'completedAt' ||
      view.sortDirection !== SortOrder.Desc
    );
  });

  protected readonly highlightActiveControlsLabel = computed(() => {
    const appliedView = this.profileResultsStore.effectiveAppliedView();
    const parts: string[] = [];

    if (appliedView.questId) {
      parts.push(
        `Квест: ${this.profileResultsStore.selectedQuestTitle() ?? 'Выбранный квест'}`
      );
    }

    if (
      appliedView.sortField !== 'completedAt' ||
      appliedView.sortDirection !== SortOrder.Desc
    ) {
      parts.push(
        `Сортировка: ${this.getSortingLabel(
          appliedView.sortField,
          appliedView.sortDirection
        )}`
      );
    }

    return parts.length > 0
      ? `Активные параметры: ${parts.join('; ')}`
      : 'Используются параметры по умолчанию';
  });

  protected readonly summaryItems = computed<SummaryItem[]>(() => {
    const appliedView = this.profileResultsStore.effectiveAppliedView();

    return [
      {
        key: 'quest',
        label: 'Квест',
        value: appliedView.questId
          ? this.profileResultsStore.selectedQuestTitle() ?? 'Выбранный квест'
          : 'Все квесты'
      },
      {
        key: 'sorting',
        label: 'Сортировка',
        value: this.getSortingLabel(
          appliedView.sortField,
          appliedView.sortDirection
        )
      }
    ];
  });

  constructor() {
    void this.profileResultsStore.load();
  }

  protected onQuestFilterChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    this.profileResultsStore.setQuestFilter(target?.value ?? null);
  }

  protected onSortingChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    const value = target?.value as SortingValue | undefined;

    switch (value) {
      case 'completedAt:asc':
        this.profileResultsStore.setSorting('completedAt', SortOrder.Asc);
        break;
      case 'questTitle:asc':
        this.profileResultsStore.setSorting('questTitle', SortOrder.Asc);
        break;
      case 'questTitle:desc':
        this.profileResultsStore.setSorting('questTitle', SortOrder.Desc);
        break;
      default:
        this.profileResultsStore.setSorting('completedAt', SortOrder.Desc);
        break;
    }
  }

  protected async onControlsExpandedChange(nextExpanded: boolean): Promise<void> {
    this.controlsExpanded.set(nextExpanded);

    if (!nextExpanded && this.profileResultsStore.isDirty()) {
      await this.profileResultsStore.applyView();
    }
  }

  protected applyView(): void {
    void this.profileResultsStore.applyView();
  }

  protected refresh(): void {
    void this.profileResultsStore.reload();
  }

  protected resetView(): void {
    this.controlsExpanded.set(false);
    void this.profileResultsStore.resetView();
  }

  protected showMore(): void {
    void this.profileResultsStore.showMore();
  }

  private getSortingLabel(
    sortField: 'completedAt' | 'questTitle',
    sortDirection: SortOrder
  ): string {
    if (sortField === 'questTitle') {
      return sortDirection === SortOrder.Asc
        ? 'По названию квеста: А → Я'
        : 'По названию квеста: Я → А';
    }

    return sortDirection === SortOrder.Asc
      ? 'По дате выполнения: сначала старые'
      : 'По дате выполнения: сначала новые';
  }
}
