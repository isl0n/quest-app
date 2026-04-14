import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { Observable, ReplaySubject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { QaToastService } from '@quest-app/web-ui';

import { ChangePassword } from './change-password';

interface ChangePasswordComponentApi {
  currentPasswordControl: {
    setValue(value: string): void;
    errors: Record<string, unknown> | null;
    getError(code: string): unknown;
  };
  newPasswordControl: {
    setValue(value: string): void;
    errors: Record<string, unknown> | null;
    getError(code: string): unknown;
  };
  confirmPasswordControl: {
    setValue(value: string): void;
    errors: Record<string, unknown> | null;
    getError(code: string): unknown;
  };
  submitErrorMessage(): string | null;
  isSubmitting(): boolean;
  isBusy(): boolean;
  hideCurrentPassword(): boolean;
  hideNewPassword(): boolean;
  hideConfirmPassword(): boolean;
  toggleCurrentPasswordVisibility(): void;
  toggleNewPasswordVisibility(): void;
  toggleConfirmPasswordVisibility(): void;
  getCurrentPasswordErrorMessage(): string | null;
  getNewPasswordErrorMessage(): string | null;
  getConfirmPasswordErrorMessage(): string | null;
  submit(): Promise<void>;
}

describe('ChangePassword', () => {
  let apolloMock: {
    mutate: ReturnType<typeof vi.fn>;
  };
  let toastMock: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };
  let router: Router;

  beforeEach(async () => {
    apolloMock = {
      mutate: vi.fn(),
    };
    toastMock = {
      success: vi.fn(),
      error: vi.fn(),
      info: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ChangePassword],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: apolloMock },
        { provide: QaToastService, useValue: toastMock },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  it('submits changeMyPassword, shows success toast, and returns to profile', async () => {
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          changeMyPassword: true,
        },
      })
    );

    const fixture = TestBed.createComponent(ChangePassword);
    const component = fixture.componentInstance as unknown as ChangePasswordComponentApi;

    component.currentPasswordControl.setValue('old-secret');
    component.newPasswordControl.setValue('new-secret');
    component.confirmPasswordControl.setValue('new-secret');

    await component.submit();

    expect(apolloMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: {
            currentPassword: 'old-secret',
            newPassword: 'new-secret',
          },
        },
      })
    );
    expect(toastMock.success).toHaveBeenCalledWith('Пароль обновлён.');
    expect(router.navigate).toHaveBeenCalledWith(['/profile']);
  });

  it('blocks whitespace-only and mismatched passwords locally', async () => {
    const fixture = TestBed.createComponent(ChangePassword);
    const component = fixture.componentInstance as unknown as ChangePasswordComponentApi;

    component.currentPasswordControl.setValue('   ');
    component.newPasswordControl.setValue('next-secret');
    component.confirmPasswordControl.setValue('mismatch-secret');

    await component.submit();

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(component.currentPasswordControl.errors).toMatchObject({
      api: 'Укажи текущий пароль.',
    });

    component.currentPasswordControl.setValue('old-secret');
    component.newPasswordControl.setValue('new-secret');
    component.confirmPasswordControl.setValue('other-secret');

    await component.submit();

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(component.confirmPasswordControl.errors).toMatchObject({
      api: 'Пароли не совпадают.',
    });
  });

  it('blocks a whitespace-only new password locally and exposes the field message', async () => {
    const fixture = TestBed.createComponent(ChangePassword);
    const component = fixture.componentInstance as unknown as ChangePasswordComponentApi;

    component.currentPasswordControl.setValue('old-secret');
    component.newPasswordControl.setValue('   ');
    component.confirmPasswordControl.setValue('   ');

    await component.submit();

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(component.newPasswordControl.errors).toMatchObject({
      api: 'Укажи новый пароль.',
    });
    expect(component.getNewPasswordErrorMessage()).toBe('Укажи новый пароль.');
  });

  it('maps invalid current password errors to the current-password field', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => new Error('Invalid current password'))
    );

    const fixture = TestBed.createComponent(ChangePassword);
    const component = fixture.componentInstance as unknown as ChangePasswordComponentApi;

    component.currentPasswordControl.setValue('bad-secret');
    component.newPasswordControl.setValue('new-secret');
    component.confirmPasswordControl.setValue('new-secret');

    await component.submit();

    expect(component.currentPasswordControl.errors).toMatchObject({
      api: 'Текущий пароль указан неверно.',
    });
    expect(component.submitErrorMessage()).toBeNull();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('maps nested authentication errors to the current-password field', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => ({
        graphQLErrors: [
          {
            message: 'Access denied',
            extensions: {
              code: 'UNAUTHENTICATED',
            },
          },
        ],
      }))
    );

    const fixture = TestBed.createComponent(ChangePassword);
    const component = fixture.componentInstance as unknown as ChangePasswordComponentApi;

    component.currentPasswordControl.setValue('old-secret');
    component.newPasswordControl.setValue('new-secret');
    component.confirmPasswordControl.setValue('new-secret');

    await component.submit();

    expect(component.currentPasswordControl.getError('api')).toBe(
      'Текущий пароль указан неверно.'
    );
    expect(component.getCurrentPasswordErrorMessage()).toBe(
      'Текущий пароль указан неверно.'
    );
    expect(component.submitErrorMessage()).toBeNull();
  });

  it('shows a generic submit error and toggles password visibility locally', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => new Error('Server is unavailable'))
    );

    const fixture = TestBed.createComponent(ChangePassword);
    const component = fixture.componentInstance as unknown as ChangePasswordComponentApi;

    expect(component.hideCurrentPassword()).toBe(true);
    expect(component.hideNewPassword()).toBe(true);
    expect(component.hideConfirmPassword()).toBe(true);

    component.toggleCurrentPasswordVisibility();
    component.toggleNewPasswordVisibility();
    component.toggleConfirmPasswordVisibility();

    expect(component.hideCurrentPassword()).toBe(false);
    expect(component.hideNewPassword()).toBe(false);
    expect(component.hideConfirmPassword()).toBe(false);

    component.currentPasswordControl.setValue('old-secret');
    component.newPasswordControl.setValue('new-secret');
    component.confirmPasswordControl.setValue('new-secret');

    await component.submit();

    expect(component.submitErrorMessage()).toBe(
      'Не удалось обновить пароль. Попробуйте ещё раз.'
    );
    expect(toastMock.success).not.toHaveBeenCalled();
  });

  it('falls back to the generic submit error when mutation payload is unsuccessful', async () => {
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          changeMyPassword: false,
        },
      })
    );

    const fixture = TestBed.createComponent(ChangePassword);
    const component = fixture.componentInstance as unknown as ChangePasswordComponentApi;

    component.currentPasswordControl.setValue('old-secret');
    component.newPasswordControl.setValue('new-secret');
    component.confirmPasswordControl.setValue('new-secret');

    await component.submit();

    expect(component.submitErrorMessage()).toBe(
      'Не удалось обновить пароль. Попробуйте ещё раз.'
    );
    expect(component.currentPasswordControl.getError('api')).toBeNull();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('clears submit and field api errors after the user changes form values', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => new Error('Server is unavailable'))
    );

    const fixture = TestBed.createComponent(ChangePassword);
    const component = fixture.componentInstance as unknown as ChangePasswordComponentApi;

    component.currentPasswordControl.setValue('old-secret');
    component.newPasswordControl.setValue('new-secret');
    component.confirmPasswordControl.setValue('new-secret');

    await component.submit();

    expect(component.submitErrorMessage()).toBe(
      'Не удалось обновить пароль. Попробуйте ещё раз.'
    );

    component.confirmPasswordControl.setValue('changed-secret');

    expect(component.confirmPasswordControl.getError('api')).toBeNull();
    expect(component.submitErrorMessage()).toBeNull();
  });

  it('ignores repeated submit calls while the first password change request is still pending', async () => {
    const mutateResult$ = new ReplaySubject<{
      data: { changeMyPassword: boolean };
    }>(1);

    apolloMock.mutate.mockReturnValue(
      mutateResult$ as unknown as Observable<{
        data: { changeMyPassword: boolean };
      }>
    );

    const fixture = TestBed.createComponent(ChangePassword);
    const component = fixture.componentInstance as unknown as ChangePasswordComponentApi;

    component.currentPasswordControl.setValue('old-secret');
    component.newPasswordControl.setValue('new-secret');
    component.confirmPasswordControl.setValue('new-secret');

    const firstSubmit = component.submit();

    expect(component.isSubmitting()).toBe(true);
    expect(component.isBusy()).toBe(true);

    await component.submit();

    expect(apolloMock.mutate).toHaveBeenCalledTimes(1);

    mutateResult$.next({
      data: {
        changeMyPassword: true,
      },
    });
    mutateResult$.complete();

    await firstSubmit;

    expect(component.isSubmitting()).toBe(false);
    expect(component.isBusy()).toBe(false);
  });
});
