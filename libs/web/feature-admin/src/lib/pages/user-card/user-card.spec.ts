import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  ParamMap,
  provideRouter
} from '@angular/router';
import { Apollo } from 'apollo-angular';
import { MatDialog } from '@angular/material/dialog';
import { BehaviorSubject, of } from 'rxjs';
import { vi } from 'vitest';

import { QaToastService } from '@quest-app/web-ui';

import { UserDetailsStore } from '../../data-access/user-details.store';
import { UserResultsStore } from '../../data-access/user-results.store';
import { UserCard } from './user-card';

interface UserCardComponentApi {
  roleLabel(): string;
  reload(): void;
  reloadResults(): void;
  onPageChange(event: { pageSize: number; pageIndex: number }): void;
  archiveResult(result: {
    id: string;
    completedAt: string;
    score: number;
    questId: string;
    quest: { title: string };
  }): Promise<void>;
  changePassword(): Promise<void>;
}

describe('UserCard', () => {
  let routeParamMap$: BehaviorSubject<ParamMap>;
  let apolloMock: { mutate: ReturnType<typeof vi.fn> };
  let dialogMock: { open: ReturnType<typeof vi.fn> };
  let toastMock: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
  };
  let storeMock: {
    user: WritableSignal<{
      id: string;
      userName: string;
      email: string;
      role: 'USER' | 'ADMIN';
      _count: {
        results: number;
        archivedResults: number;
        authoredQuests: number;
      };
    } | null>;
    isLoading: WritableSignal<boolean>;
    isNotFound: WritableSignal<boolean>;
    hasError: WritableSignal<boolean>;
    errorMessage: WritableSignal<string | null>;
    load: ReturnType<typeof vi.fn>;
    reload: ReturnType<typeof vi.fn>;
    reset: ReturnType<typeof vi.fn>;
  };
  let resultsStoreMock: {
    isLoading: WritableSignal<boolean>;
    hasError: WritableSignal<boolean>;
    isEmpty: WritableSignal<boolean>;
    hasResults: WritableSignal<boolean>;
    totalCount: WritableSignal<number>;
    pageIndex: WritableSignal<number>;
    pageSize: WritableSignal<number>;
    canGoPreviousPage: WritableSignal<boolean>;
    errorMessage: WritableSignal<string | null>;
    items: WritableSignal<
      Array<{
        id: string;
        completedAt: string;
        score: number;
        questId: string;
        quest: { title: string };
      }>
    >;
    load: ReturnType<typeof vi.fn>;
    reload: ReturnType<typeof vi.fn>;
    reset: ReturnType<typeof vi.fn>;
    setPageSize: ReturnType<typeof vi.fn>;
    setPageIndex: ReturnType<typeof vi.fn>;
    goToPreviousPage: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    routeParamMap$ = new BehaviorSubject(convertToParamMap({ id: 'user-1' }));
    apolloMock = {
      mutate: vi.fn()
    };
    dialogMock = {
      open: vi.fn()
    };
    toastMock = {
      success: vi.fn(),
      error: vi.fn()
    };
    storeMock = {
      user: signal({
        id: 'user-1',
        userName: 'roman',
        email: 'roman@example.com',
        role: 'ADMIN',
        _count: {
          results: 2,
          archivedResults: 1,
          authoredQuests: 3
        }
      }),
      isLoading: signal(false),
      isNotFound: signal(false),
      hasError: signal(false),
      errorMessage: signal(null),
      load: vi.fn().mockResolvedValue(undefined),
      reload: vi.fn().mockResolvedValue(undefined),
      reset: vi.fn()
    };
    resultsStoreMock = {
      isLoading: signal(false),
      hasError: signal(false),
      isEmpty: signal(false),
      hasResults: signal(true),
      totalCount: signal(3),
      pageIndex: signal(0),
      pageSize: signal(5),
      canGoPreviousPage: signal(false),
      errorMessage: signal(null),
      items: signal([
        {
          id: 'result-1',
          completedAt: '2026-03-29T10:15:00.000Z',
          score: 8,
          questId: 'quest-1',
          quest: { title: 'Космос' }
        }
      ]),
      load: vi.fn().mockResolvedValue(undefined),
      reload: vi.fn().mockResolvedValue(undefined),
      reset: vi.fn(),
      setPageSize: vi.fn().mockResolvedValue(undefined),
      setPageIndex: vi.fn().mockResolvedValue(undefined),
      goToPreviousPage: vi.fn().mockResolvedValue(undefined)
    };

    await TestBed.configureTestingModule({
      imports: [UserCard],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: apolloMock },
        { provide: MatDialog, useValue: dialogMock },
        { provide: QaToastService, useValue: toastMock },
        { provide: UserDetailsStore, useValue: storeMock },
        { provide: UserResultsStore, useValue: resultsStoreMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: routeParamMap$.value },
            paramMap: routeParamMap$.asObservable()
          }
        }
      ]
    }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads user and results on route init and derives the current role label', () => {
    const fixture = TestBed.createComponent(UserCard);
    const component = fixture.componentInstance as unknown as UserCardComponentApi;

    fixture.detectChanges();

    expect(storeMock.load).toHaveBeenCalledWith('user-1');
    expect(resultsStoreMock.load).toHaveBeenCalledWith('user-1');
    expect(component.roleLabel()).toBe('Администратор');
  });

  it('maps paginator and reload actions to the stores', () => {
    const fixture = TestBed.createComponent(UserCard);
    const component = fixture.componentInstance as unknown as UserCardComponentApi;

    component.onPageChange({ pageSize: 10, pageIndex: 0 });
    component.onPageChange({ pageSize: 5, pageIndex: 2 });
    component.reload();
    component.reloadResults();

    expect(resultsStoreMock.setPageSize).toHaveBeenCalledWith(10);
    expect(resultsStoreMock.setPageIndex).toHaveBeenCalledWith(2);
    expect(storeMock.reload).toHaveBeenCalledTimes(1);
    expect(resultsStoreMock.reload).toHaveBeenCalledTimes(2);
  });

  it('archives a result through the dialog flow and refreshes data on success', async () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () =>
        of({
          reason: 'дубликат'
        })
    });
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          questResultArchiveCreate: {
            id: 'archive-1'
          }
        }
      })
    );

    const fixture = TestBed.createComponent(UserCard);
    const component = fixture.componentInstance as unknown as UserCardComponentApi;

    await component.archiveResult({
      id: 'result-1',
      completedAt: '2026-03-29T10:15:00.000Z',
      score: 8,
      questId: 'quest-1',
      quest: { title: 'Космос' }
    });

    expect(apolloMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: {
            questResultId: 'result-1',
            reason: 'дубликат'
          }
        }
      })
    );
    expect(resultsStoreMock.reload).toHaveBeenCalledTimes(1);
    expect(storeMock.reload).toHaveBeenCalledTimes(1);
    expect(toastMock.success).toHaveBeenCalledWith(
      'Результат по квесту «Космос» перенесён в архив.'
    );
  });

  it('changes the password through the dialog flow and shows a success toast', async () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of('  new-secret  ')
    });
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          adminResetPassword: true
        }
      })
    );

    const fixture = TestBed.createComponent(UserCard);
    const component = fixture.componentInstance as unknown as UserCardComponentApi;

    await component.changePassword();

    expect(apolloMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: {
            userId: 'user-1',
            newPassword: '  new-secret  '
          }
        }
      })
    );
    expect(toastMock.success).toHaveBeenCalledWith(
      'Пароль для пользователя «roman» обновлён.'
    );
  });

  it('resets both stores when the route param becomes empty', async () => {
    const fixture = TestBed.createComponent(UserCard);

    fixture.detectChanges();
    routeParamMap$.next(convertToParamMap({}));
    await fixture.whenStable();

    expect(storeMock.reset).toHaveBeenCalledTimes(1);
    expect(resultsStoreMock.reset).toHaveBeenCalledTimes(1);
  });

  it('skips archive mutation when the archive dialog is cancelled', async () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(undefined),
    });

    const fixture = TestBed.createComponent(UserCard);
    const component = fixture.componentInstance as unknown as UserCardComponentApi;

    await component.archiveResult({
      id: 'result-1',
      completedAt: '2026-03-29T10:15:00.000Z',
      score: 8,
      questId: 'quest-1',
      quest: { title: 'Космос' },
    });

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(toastMock.success).not.toHaveBeenCalled();
    expect(toastMock.error).not.toHaveBeenCalled();
  });

  it('moves to the previous page after archive when the current page becomes empty', async () => {
    resultsStoreMock.items.set([
      {
        id: 'result-1',
        completedAt: '2026-03-29T10:15:00.000Z',
        score: 8,
        questId: 'quest-1',
        quest: { title: 'Космос' },
      },
    ]);
    resultsStoreMock.canGoPreviousPage.set(true);
    dialogMock.open.mockReturnValue({
      afterClosed: () =>
        of({
          reason: undefined,
        }),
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

    const fixture = TestBed.createComponent(UserCard);
    const component = fixture.componentInstance as unknown as UserCardComponentApi;

    await component.archiveResult({
      id: 'result-1',
      completedAt: '2026-03-29T10:15:00.000Z',
      score: 8,
      questId: 'quest-1',
      quest: { title: 'Космос' },
    });

    expect(resultsStoreMock.goToPreviousPage).toHaveBeenCalledTimes(1);
    expect(resultsStoreMock.reload).not.toHaveBeenCalled();
    expect(storeMock.reload).toHaveBeenCalledTimes(1);
    expect(toastMock.success).toHaveBeenCalledTimes(1);
  });

  it('shows an error toast when archive transfer fails', async () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () =>
        of({
          reason: 'дубликат',
        }),
    });
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          questResultArchiveCreate: null,
        },
      }),
    );

    const fixture = TestBed.createComponent(UserCard);
    const component = fixture.componentInstance as unknown as UserCardComponentApi;

    await component.archiveResult({
      id: 'result-1',
      completedAt: '2026-03-29T10:15:00.000Z',
      score: 8,
      questId: 'quest-1',
      quest: { title: 'Космос' },
    });

    expect(toastMock.error).toHaveBeenCalledWith(
      'Не удалось подтвердить перенос результата в архив.',
    );
    expect(resultsStoreMock.reload).not.toHaveBeenCalled();
  });

  it('ignores blank password values returned from the reset-password dialog', async () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of('   '),
    });

    const fixture = TestBed.createComponent(UserCard);
    const component = fixture.componentInstance as unknown as UserCardComponentApi;

    await component.changePassword();

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(toastMock.success).not.toHaveBeenCalled();
    expect(toastMock.error).not.toHaveBeenCalled();
  });

  it('shows an error toast when password reset fails', async () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of('new-secret'),
    });
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          adminResetPassword: false,
        },
      }),
    );

    const fixture = TestBed.createComponent(UserCard);
    const component = fixture.componentInstance as unknown as UserCardComponentApi;

    await component.changePassword();

    expect(toastMock.error).toHaveBeenCalledWith(
      'Не удалось подтвердить смену пароля.',
    );
    expect(toastMock.success).not.toHaveBeenCalled();
  });
});
