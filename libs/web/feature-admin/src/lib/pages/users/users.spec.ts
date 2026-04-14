import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import {
  Role,
  SortOrder,
  UserOrderField
} from '@quest-app/web-data-access-gql';

import { UsersListStore } from '../../data-access/users-list.store';
import { Users } from './users';

interface UsersComponentApi {
  controlsExpanded: WritableSignal<boolean>;
  sortingValue(): string;
  roleFilterValue(): 'all' | 'admin' | 'user';
  hasCustomAppliedControls(): boolean;
  highlightActiveControlsLabel(): string;
  summaryItems(): Array<{
    key: 'userName' | 'email' | 'role' | 'sorting';
    label: string;
    value: string;
  }>;
  onUserNameInput(event: Event): void;
  onEmailInput(event: Event): void;
  onFilterKeydown(event: KeyboardEvent): void;
  onRoleFilterChange(event: Event): void;
  onSortingChange(event: Event): void;
  onControlsExpandedChange(nextExpanded: boolean): Promise<void>;
  applyView(): void;
  refresh(): void;
  resetView(): void;
  onPageChange(event: { pageIndex: number; pageSize: number }): void;
  selectUser(userId: string): void;
  roleLabel(role: Role): string;
}

describe('Users', () => {
  let storeMock: {
    isDirty: WritableSignal<boolean>;
    isLoading: WritableSignal<boolean>;
    hasError: WritableSignal<boolean>;
    isEmpty: WritableSignal<boolean>;
    items: WritableSignal<unknown[]>;
    totalCount: WritableSignal<number>;
    errorMessage: WritableSignal<string | null>;
    view: WritableSignal<{
      userNameContains: string;
      emailContains: string;
      orderField: UserOrderField;
      orderDirection: SortOrder;
      role: Role | null;
      selectedUserId: string | null;
    }>;
    appliedView: WritableSignal<{
      pageIndex: number;
      pageSize: number;
      userNameContains: string;
      emailContains: string;
      orderField: UserOrderField;
      orderDirection: SortOrder;
      role: Role | null;
    }>;
    load: ReturnType<typeof vi.fn>;
    setUserNameFilter: ReturnType<typeof vi.fn>;
    setEmailFilter: ReturnType<typeof vi.fn>;
    setRoleFilter: ReturnType<typeof vi.fn>;
    setSorting: ReturnType<typeof vi.fn>;
    applyView: ReturnType<typeof vi.fn>;
    refresh: ReturnType<typeof vi.fn>;
    resetView: ReturnType<typeof vi.fn>;
    selectUser: ReturnType<typeof vi.fn>;
    setPageSize: ReturnType<typeof vi.fn>;
    setPageIndex: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    storeMock = {
      isDirty: signal(false),
      isLoading: signal(false),
      hasError: signal(false),
      isEmpty: signal(false),
      items: signal([]),
      totalCount: signal(0),
      errorMessage: signal(null),
      view: signal({
        userNameContains: '',
        emailContains: '',
        orderField: UserOrderField.UserName,
        orderDirection: SortOrder.Asc,
        role: null,
        selectedUserId: null
      }),
      appliedView: signal({
        pageIndex: 0,
        pageSize: 5,
        userNameContains: '',
        emailContains: '',
        orderField: UserOrderField.UserName,
        orderDirection: SortOrder.Asc,
        role: null
      }),
      load: vi.fn().mockResolvedValue(undefined),
      setUserNameFilter: vi.fn(),
      setEmailFilter: vi.fn(),
      setRoleFilter: vi.fn(),
      setSorting: vi.fn(),
      applyView: vi.fn().mockResolvedValue(undefined),
      refresh: vi.fn().mockResolvedValue(undefined),
      resetView: vi.fn().mockResolvedValue(undefined),
      selectUser: vi.fn(),
      setPageSize: vi.fn().mockResolvedValue(undefined),
      setPageIndex: vi.fn().mockResolvedValue(undefined)
    };

    await TestBed.configureTestingModule({
      imports: [Users],
      providers: [
        provideRouter([]),
        { provide: UsersListStore, useValue: storeMock }
      ]
    }).compileComponents();
  });

  it('loads the users list on construction and maps filter/sorting actions to the store', () => {
    const fixture = TestBed.createComponent(Users);
    const component = fixture.componentInstance as unknown as UsersComponentApi;
    const preventDefault = vi.fn();

    component.onUserNameInput({
      target: { value: 'roman' }
    } as unknown as Event);
    component.onEmailInput({
      target: { value: 'admin@example.com' }
    } as unknown as Event);
    component.onFilterKeydown({
      key: 'Enter',
      preventDefault
    } as unknown as KeyboardEvent);
    component.onRoleFilterChange({
      target: { value: 'admin' }
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'email:desc' }
    } as unknown as Event);

    expect(storeMock.load).toHaveBeenCalledTimes(1);
    expect(storeMock.setUserNameFilter).toHaveBeenCalledWith('roman');
    expect(storeMock.setEmailFilter).toHaveBeenCalledWith('admin@example.com');
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(storeMock.applyView).toHaveBeenCalledTimes(1);
    expect(storeMock.setRoleFilter).toHaveBeenCalledWith(Role.Admin);
    expect(storeMock.setSorting).toHaveBeenCalledWith(
      UserOrderField.Email,
      SortOrder.Desc
    );
  });

  it('auto-applies dirty controls on collapse and resets the expanded state', async () => {
    storeMock.isDirty.set(true);

    const fixture = TestBed.createComponent(Users);
    const component = fixture.componentInstance as unknown as UsersComponentApi;

    await component.onControlsExpandedChange(false);
    component.resetView();

    expect(component.controlsExpanded()).toBe(false);
    expect(storeMock.applyView).toHaveBeenCalledTimes(1);
    expect(storeMock.resetView).toHaveBeenCalledTimes(1);
  });

  it('derives user-facing role labels', () => {
    const fixture = TestBed.createComponent(Users);
    const component = fixture.componentInstance as unknown as UsersComponentApi;

    expect(component.roleLabel(Role.Admin)).toBe('Администратор');
    expect(component.roleLabel(Role.User)).toBe('Пользователь');
  });

  it('covers additional role, sorting, paging and selection branches', async () => {
    storeMock.appliedView.set({
      pageIndex: 1,
      pageSize: 5,
      userNameContains: '',
      emailContains: '',
      orderField: UserOrderField.UserName,
      orderDirection: SortOrder.Asc,
      role: null,
    });

    const fixture = TestBed.createComponent(Users);
    const component = fixture.componentInstance as unknown as UsersComponentApi;
    const preventDefault = vi.fn();

    component.onFilterKeydown({
      key: 'Escape',
      preventDefault,
    } as unknown as KeyboardEvent);
    component.onRoleFilterChange({
      target: { value: 'user' },
    } as unknown as Event);
    component.onRoleFilterChange({
      target: { value: 'all' },
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'role:asc' },
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'id:desc' },
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'unexpected' },
    } as unknown as Event);
    await component.onControlsExpandedChange(true);
    component.onPageChange({ pageIndex: 1, pageSize: 10 });
    component.onPageChange({ pageIndex: 2, pageSize: 5 });
    component.refresh();
    component.applyView();
    component.selectUser('user-9');

    expect(preventDefault).not.toHaveBeenCalled();
    expect(component.controlsExpanded()).toBe(true);
    expect(storeMock.applyView).toHaveBeenCalledTimes(1);
    expect(storeMock.refresh).toHaveBeenCalledTimes(1);
    expect(storeMock.setRoleFilter).toHaveBeenNthCalledWith(1, Role.User);
    expect(storeMock.setRoleFilter).toHaveBeenNthCalledWith(2, null);
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      1,
      UserOrderField.Role,
      SortOrder.Asc,
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      2,
      UserOrderField.Id,
      SortOrder.Desc,
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      3,
      UserOrderField.UserName,
      SortOrder.Asc,
    );
    expect(storeMock.setPageSize).toHaveBeenCalledWith(10);
    expect(storeMock.setPageIndex).toHaveBeenCalledWith(2);
    expect(storeMock.selectUser).toHaveBeenCalledWith('user-9');
  });

  it('keeps default control labels when users filters are untouched', () => {
    const fixture = TestBed.createComponent(Users);
    const component = fixture.componentInstance as unknown as UsersComponentApi;

    expect(component.sortingValue()).toBe('userName:asc');
    expect(component.roleFilterValue()).toBe('all');
    expect(component.hasCustomAppliedControls()).toBe(false);
    expect(component.highlightActiveControlsLabel()).toBe(
      'Используются параметры по умолчанию',
    );
    expect(component.summaryItems()).toEqual([
      { key: 'userName', label: 'Имя', value: 'Все' },
      { key: 'email', label: 'Email', value: 'Все' },
      { key: 'role', label: 'Роль', value: 'Все' },
      {
        key: 'sorting',
        label: 'Сортировка',
        value: 'Имя: А → Я',
      },
    ]);
  });

  it('derives non-default labels for role filters and sorting directions', () => {
    storeMock.view.set({
      userNameContains: '',
      emailContains: '',
      orderField: UserOrderField.Role,
      orderDirection: SortOrder.Desc,
      role: Role.User,
      selectedUserId: null,
    });
    storeMock.appliedView.set({
      pageIndex: 0,
      pageSize: 10,
      userNameContains: '  Роман  ',
      emailContains: ' admin@example.com ',
      orderField: UserOrderField.Id,
      orderDirection: SortOrder.Desc,
      role: Role.Admin,
    });

    const fixture = TestBed.createComponent(Users);
    const component = fixture.componentInstance as unknown as UsersComponentApi;

    expect(component.sortingValue()).toBe('role:desc');
    expect(component.roleFilterValue()).toBe('user');
    expect(component.hasCustomAppliedControls()).toBe(true);
    expect(component.highlightActiveControlsLabel()).toBe(
      'Активные параметры: Имя: Роман; Email: admin@example.com; Роль: Только администраторы; Сортировка: Код: ↓',
    );
    expect(component.summaryItems()).toEqual([
      { key: 'userName', label: 'Имя', value: 'Роман' },
      { key: 'email', label: 'Email', value: 'admin@example.com' },
      {
        key: 'role',
        label: 'Роль',
        value: 'Только администраторы',
      },
      {
        key: 'sorting',
        label: 'Сортировка',
        value: 'Код: ↓',
      },
    ]);
  });

  it('handles empty input targets and ignores page changes without actual changes', () => {
    storeMock.appliedView.set({
      pageIndex: 2,
      pageSize: 20,
      userNameContains: '',
      emailContains: '',
      orderField: UserOrderField.UserName,
      orderDirection: SortOrder.Asc,
      role: null,
    });

    const fixture = TestBed.createComponent(Users);
    const component = fixture.componentInstance as unknown as UsersComponentApi;

    component.onUserNameInput({ target: null } as unknown as Event);
    component.onEmailInput({ target: null } as unknown as Event);
    component.onPageChange({ pageIndex: 2, pageSize: 20 });
    component.onRoleFilterChange({ target: null } as unknown as Event);
    component.onSortingChange({
      target: { value: 'userName:asc' },
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'email:asc' },
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'role:desc' },
    } as unknown as Event);
    component.onSortingChange({
      target: { value: 'id:asc' },
    } as unknown as Event);

    expect(storeMock.setUserNameFilter).toHaveBeenCalledWith('');
    expect(storeMock.setEmailFilter).toHaveBeenCalledWith('');
    expect(storeMock.setPageSize).not.toHaveBeenCalled();
    expect(storeMock.setPageIndex).not.toHaveBeenCalled();
    expect(storeMock.setRoleFilter).toHaveBeenCalledWith(null);
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      1,
      UserOrderField.UserName,
      SortOrder.Asc,
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      2,
      UserOrderField.Email,
      SortOrder.Asc,
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      3,
      UserOrderField.Role,
      SortOrder.Desc,
    );
    expect(storeMock.setSorting).toHaveBeenNthCalledWith(
      4,
      UserOrderField.Id,
      SortOrder.Asc,
    );
  });
});
