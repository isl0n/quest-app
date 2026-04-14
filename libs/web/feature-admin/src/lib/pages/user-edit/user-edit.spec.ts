import { WritableSignal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import {
  ActivatedRoute,
  convertToParamMap,
  ParamMap,
  provideRouter,
  Router
} from '@angular/router';
import { Apollo } from 'apollo-angular';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Role } from '@quest-app/web-data-access-gql';
import { QaToastService } from '@quest-app/web-ui';

import { UserDetailsStore } from '../../data-access/user-details.store';
import { UserEdit } from './user-edit';

interface AdminUserDetailsMock {
  id: string;
  userName: string;
  email: string;
  role: Role;
  _count: {
    results: number;
    archivedResults: number;
    authoredQuests: number;
  };
}

interface UserEditComponentApi {
  form: FormGroup<{
    userName: FormControl<string>;
    email: FormControl<string>;
    role: FormControl<Role>;
  }>;
  userNameControl: FormControl<string>;
  emailControl: FormControl<string>;
  roleControl: FormControl<Role>;
  roleLabel(): string;
  isSubmitting(): boolean;
  submitErrorMessage(): string | null;
  reload(): void;
  submit(): Promise<void>;
}

describe('UserEdit', () => {
  let apolloMock: { mutate: ReturnType<typeof vi.fn> };
  let toastMock: { success: ReturnType<typeof vi.fn> };
  let routeParamMap$: BehaviorSubject<ParamMap>;
  let storeMock: {
    user: WritableSignal<AdminUserDetailsMock | null>;
    errorMessage: WritableSignal<string | null>;
    isIdle: WritableSignal<boolean>;
    isLoading: WritableSignal<boolean>;
    isReady: WritableSignal<boolean>;
    isNotFound: WritableSignal<boolean>;
    hasError: WritableSignal<boolean>;
    load: ReturnType<typeof vi.fn>;
    reload: ReturnType<typeof vi.fn>;
    reset: ReturnType<typeof vi.fn>;
  };
  let router: Router;
  let navigateSpy: ReturnType<typeof vi.spyOn>;

  const buildUser = (
    overrides?: Partial<AdminUserDetailsMock>
  ): AdminUserDetailsMock => ({
    id: 'user-1',
    userName: 'Исходный пользователь',
    email: 'initial@example.com',
    role: Role.User,
    _count: {
      results: 2,
      archivedResults: 1,
      authoredQuests: 0
    },
    ...overrides
  });

  beforeEach(async () => {
    routeParamMap$ = new BehaviorSubject(convertToParamMap({ id: 'user-1' }));
    apolloMock = {
      mutate: vi.fn()
    };
    toastMock = {
      success: vi.fn()
    };
    storeMock = {
      user: signal(buildUser()),
      errorMessage: signal(null),
      isIdle: signal(false),
      isLoading: signal(false),
      isReady: signal(true),
      isNotFound: signal(false),
      hasError: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      reload: vi.fn().mockResolvedValue(undefined),
      reset: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [UserEdit],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: apolloMock },
        { provide: QaToastService, useValue: toastMock },
        { provide: UserDetailsStore, useValue: storeMock },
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

  it('loads the user by route id, hydrates the form, and exposes the current role label', async () => {
    const fixture = TestBed.createComponent(UserEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as UserEditComponentApi;

    expect(storeMock.load).toHaveBeenCalledWith('user-1');
    expect(component.form.getRawValue()).toEqual({
      userName: 'Исходный пользователь',
      email: 'initial@example.com',
      role: Role.User
    });
    expect(component.roleLabel()).toBe('Пользователь');
  });

  it('submits trimmed values and navigates back to the saved user page', async () => {
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          adminUpdateUser: {
            id: 'user-1',
            userName: 'Обновлённый пользователь'
          }
        }
      })
    );

    const fixture = TestBed.createComponent(UserEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as UserEditComponentApi;

    component.form.setValue({
      userName: '  Обновлённый пользователь  ',
      email: 'updated@example.com',
      role: Role.Admin
    });

    await component.submit();

    expect(apolloMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: {
            id: 'user-1',
            userName: 'Обновлённый пользователь',
            email: 'updated@example.com',
            role: Role.Admin
          }
        }
      })
    );
    expect(toastMock.success).toHaveBeenCalledWith(
      'Данные пользователя «Обновлённый пользователь» сохранены.'
    );
    expect(navigateSpy).toHaveBeenCalledWith(['/users', 'user-1']);
  });

  it('maps duplicate email errors to the form field during save', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => ({
        message: 'User email already exists',
        code: 'P2002'
      }))
    );

    const fixture = TestBed.createComponent(UserEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as UserEditComponentApi;

    component.form.setValue({
      userName: 'Редактор',
      email: 'taken@example.com',
      role: Role.User
    });

    await component.submit();

    expect(component.emailControl.getError('api')).toBe(
      'Пользователь с таким email уже существует.'
    );
    expect(component.submitErrorMessage()).toBeNull();
    expect(toastMock.success).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('maps duplicate userName errors to the form field during save', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => ({
        message: 'User userName already exists',
        code: 'P2002'
      }))
    );

    const fixture = TestBed.createComponent(UserEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as UserEditComponentApi;

    component.form.setValue({
      userName: 'Редактор',
      email: 'updated@example.com',
      role: Role.User
    });

    await component.submit();

    expect(component.userNameControl.getError('api')).toBe(
      'Пользователь с таким именем уже существует.'
    );
    expect(component.submitErrorMessage()).toBeNull();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('reloads entity state on not-found save errors and resets when route id becomes empty', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => ({
        message: 'User not found',
        status: 404
      }))
    );

    const fixture = TestBed.createComponent(UserEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as UserEditComponentApi;

    component.form.setValue({
      userName: 'Редактор',
      email: 'updated@example.com',
      role: Role.Admin
    });

    await component.submit();

    expect(storeMock.load).toHaveBeenNthCalledWith(2, 'user-1');
    expect(component.submitErrorMessage()).toBeNull();
    expect(component.isSubmitting()).toBe(false);

    routeParamMap$.next(convertToParamMap({}));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(storeMock.reset).toHaveBeenCalledTimes(1);
    expect(component.form.getRawValue()).toEqual({
      userName: '',
      email: '',
      role: Role.User
    });
  });

  it('surfaces generic save errors, clears them after changes, and updates role labels', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => new Error('save failed unexpectedly'))
    );

    const fixture = TestBed.createComponent(UserEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as UserEditComponentApi;

    component.form.setValue({
      userName: 'Редактор',
      email: 'updated@example.com',
      role: Role.Admin
    });

    await component.submit();

    expect(component.submitErrorMessage()).toBe('save failed unexpectedly');
    expect(component.roleLabel()).toBe('Администратор');

    component.roleControl.setValue(Role.User);

    expect(component.roleLabel()).toBe('Пользователь');
    expect(component.submitErrorMessage()).toBeNull();

    component.emailControl.setErrors({ api: 'duplicate' });
    component.emailControl.setValue('next@example.com');

    expect(component.emailControl.getError('api')).toBeNull();
  });

  it('guards submit and reload flows when entity data is unavailable or still loading', async () => {
    storeMock.user.set(null);

    const fixture = TestBed.createComponent(UserEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as UserEditComponentApi;

    await component.submit();

    expect(apolloMock.mutate).not.toHaveBeenCalled();

    storeMock.user.set(buildUser());
    storeMock.isLoading.set(true);

    component.reload();
    await component.submit();

    expect(storeMock.reload).toHaveBeenCalledTimes(1);
    expect(apolloMock.mutate).not.toHaveBeenCalled();
  });
});
