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
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';

import {
  Role,
  SortOrder,
  UserOrderField
} from '@quest-app/web-data-access-gql';
import {
  QaCardComponent,
  QaEmptyStateComponent,
  QaErrorBlockComponent,
  QaListControlsPanelComponent,
  QaLoadingBlockComponent,
  QaPageHeaderComponent
} from '@quest-app/web-ui';

import { UsersListStore } from '../../data-access/users-list.store';

type SortingValue =
  | 'userName:asc'
  | 'userName:desc'
  | 'email:asc'
  | 'email:desc'
  | 'role:asc'
  | 'role:desc'
  | 'id:asc'
  | 'id:desc';

type RoleFilterValue = 'all' | 'admin' | 'user';

type SummaryItem = {
  key: 'userName' | 'email' | 'role' | 'sorting';
  label: string;
  value: string;
};

@Component({
  selector: 'qa-users',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatTooltipModule,
    QaCardComponent,
    QaEmptyStateComponent,
    QaErrorBlockComponent,
    QaListControlsPanelComponent,
    QaLoadingBlockComponent,
    QaPageHeaderComponent
  ],
  templateUrl: './users.html',
  styleUrl: './users.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Users {
  protected readonly store = inject(UsersListStore);

  protected readonly controlsExpanded = signal(false);

  protected readonly pageSizeOptions = [5, 10, 20, 50] as const;

  protected readonly sortingValue = computed<SortingValue>(() => {
    const view = this.store.view();

    switch (view.orderField) {
      case UserOrderField.Email:
        return view.orderDirection === SortOrder.Asc
          ? 'email:asc'
          : 'email:desc';
      case UserOrderField.Role:
        return view.orderDirection === SortOrder.Asc ? 'role:asc' : 'role:desc';
      case UserOrderField.Id:
        return view.orderDirection === SortOrder.Asc ? 'id:asc' : 'id:desc';
      default:
        return view.orderDirection === SortOrder.Asc
          ? 'userName:asc'
          : 'userName:desc';
    }
  });

  protected readonly roleFilterValue = computed<RoleFilterValue>(() => {
    const role = this.store.view().role;

    if (role === Role.Admin) {
      return 'admin';
    }

    if (role === Role.User) {
      return 'user';
    }

    return 'all';
  });

  protected readonly hasCustomAppliedControls = computed(() => {
    const view = this.store.appliedView();

    return (
      view.userNameContains.trim().length > 0 ||
      view.emailContains.trim().length > 0 ||
      view.role !== null ||
      view.orderField !== UserOrderField.UserName ||
      view.orderDirection !== SortOrder.Asc
    );
  });

  protected readonly highlightActiveControlsLabel = computed(() => {
    const view = this.store.appliedView();
    const parts: string[] = [];

    if (view.userNameContains.trim().length > 0) {
      parts.push(`Имя: ${view.userNameContains.trim()}`);
    }

    if (view.emailContains.trim().length > 0) {
      parts.push(`Email: ${view.emailContains.trim()}`);
    }

    if (view.role !== null) {
      parts.push(`Роль: ${this.getRoleFilterLabel(view.role)}`);
    }

    if (
      view.orderField !== UserOrderField.UserName ||
      view.orderDirection !== SortOrder.Asc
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
    const view = this.store.appliedView();

    return [
      {
        key: 'userName',
        label: 'Имя',
        value: view.userNameContains.trim() || 'Все'
      },
      {
        key: 'email',
        label: 'Email',
        value: view.emailContains.trim() || 'Все'
      },
      {
        key: 'role',
        label: 'Роль',
        value: this.getRoleFilterLabel(view.role)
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

  protected onEmailInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.store.setEmailFilter(target?.value ?? '');
  }

  protected onFilterKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter') {
      return;
    }

    event.preventDefault();
    void this.store.applyView();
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

  protected onRoleFilterChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    const value = target?.value as RoleFilterValue | undefined;

    switch (value) {
      case 'admin':
        this.store.setRoleFilter(Role.Admin);
        break;
      case 'user':
        this.store.setRoleFilter(Role.User);
        break;
      default:
        this.store.setRoleFilter(null);
        break;
    }
  }

  protected onSortingChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    const value = target?.value as SortingValue | undefined;

    switch (value) {
      case 'userName:asc':
        this.store.setSorting(UserOrderField.UserName, SortOrder.Asc);
        break;
      case 'email:asc':
        this.store.setSorting(UserOrderField.Email, SortOrder.Asc);
        break;
      case 'email:desc':
        this.store.setSorting(UserOrderField.Email, SortOrder.Desc);
        break;
      case 'role:asc':
        this.store.setSorting(UserOrderField.Role, SortOrder.Asc);
        break;
      case 'role:desc':
        this.store.setSorting(UserOrderField.Role, SortOrder.Desc);
        break;
      case 'id:asc':
        this.store.setSorting(UserOrderField.Id, SortOrder.Asc);
        break;
      case 'id:desc':
        this.store.setSorting(UserOrderField.Id, SortOrder.Desc);
        break;
      default:
        this.store.setSorting(UserOrderField.UserName, SortOrder.Asc);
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

  protected selectUser(userId: string): void {
    this.store.selectUser(userId);
  }

  protected roleLabel(role: Role): string {
    return role === Role.Admin ? 'Администратор' : 'Пользователь';
  }

  private getRoleFilterLabel(role: Role | null): string {
    if (role === Role.Admin) {
      return 'Только администраторы';
    }

    if (role === Role.User) {
      return 'Только пользователи';
    }

    return 'Все';
  }

  private getSortingLabel(field: UserOrderField, direction: SortOrder): string {
    switch (field) {
      case UserOrderField.Email:
        return direction === SortOrder.Asc ? 'Email: A → Z' : 'Email: Z → A';
      case UserOrderField.Role:
        return direction === SortOrder.Asc
          ? 'Роль: пользователь → администратор'
          : 'Роль: администратор → пользователь';
      case UserOrderField.Id:
        return direction === SortOrder.Asc ? 'Код: ↑' : 'Код: ↓';
      default:
        return direction === SortOrder.Asc ? 'Имя: А → Я' : 'Имя: Я → А';
    }
  }

}
