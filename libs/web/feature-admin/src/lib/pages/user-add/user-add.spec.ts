import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { provideRouter, Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Role } from '@quest-app/web-data-access-gql';
import { QaToastService } from '@quest-app/web-ui';

import { UserAdd } from './user-add';

interface UserAddComponentApi {
  form: FormGroup<{
    userName: FormControl<string>;
    email: FormControl<string>;
    password: FormControl<string>;
    role: FormControl<Role>;
  }>;
  userNameControl: FormControl<string>;
  emailControl: FormControl<string>;
  passwordControl: FormControl<string>;
  hidePassword(): boolean;
  togglePasswordVisibility(): void;
  isSubmitting(): boolean;
  submitErrorMessage(): string | null;
  getUserNameErrorMessage(): string | null;
  getEmailErrorMessage(): string | null;
  getPasswordErrorMessage(): string | null;
  submit(): Promise<void>;
}

describe('UserAdd', () => {
  let apolloMock: { mutate: ReturnType<typeof vi.fn> };
  let toastMock: { success: ReturnType<typeof vi.fn> };
  let router: Router;
  let navigateSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    apolloMock = {
      mutate: vi.fn()
    };
    toastMock = {
      success: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [UserAdd],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: apolloMock },
        { provide: QaToastService, useValue: toastMock }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('submits trimmed values and navigates to the created user page', async () => {
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          adminCreateUser: {
            id: 'user-created',
            userName: 'Новый пользователь'
          }
        }
      })
    );

    const fixture = TestBed.createComponent(UserAdd);
    const component = fixture.componentInstance as unknown as UserAddComponentApi;

    component.form.setValue({
      userName: '  Новый пользователь  ',
      email: 'user@example.com',
      password: '  secret-pass  ',
      role: Role.Admin
    });

    await component.submit();

    expect(apolloMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: {
            userName: 'Новый пользователь',
            email: 'user@example.com',
            password: 'secret-pass',
            role: Role.Admin
          }
        }
      })
    );
    expect(toastMock.success).toHaveBeenCalledWith(
      'Пользователь «Новый пользователь» добавлен.'
    );
    expect(navigateSpy).toHaveBeenCalledWith(['/users', 'user-created']);
  });

  it('maps duplicate email errors to the email control and keeps the form on page', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => ({
        message: 'User email already exists',
        status: 409
      }))
    );

    const fixture = TestBed.createComponent(UserAdd);
    const component = fixture.componentInstance as unknown as UserAddComponentApi;

    component.form.setValue({
      userName: 'Редактор',
      email: 'editor@example.com',
      password: 'secret-pass',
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

  it('toggles password visibility locally without touching submit state', () => {
    const fixture = TestBed.createComponent(UserAdd);
    const component = fixture.componentInstance as unknown as UserAddComponentApi;

    expect(component.hidePassword()).toBe(true);

    component.togglePasswordVisibility();
    expect(component.hidePassword()).toBe(false);

    component.togglePasswordVisibility();
    expect(component.hidePassword()).toBe(true);
  });

  it('blocks whitespace-only values locally without sending the mutation', async () => {
    const fixture = TestBed.createComponent(UserAdd);
    const component = fixture.componentInstance as unknown as UserAddComponentApi;

    component.form.setValue({
      userName: '   ',
      email: 'user@example.com',
      password: '   ',
      role: Role.User
    });

    await component.submit();

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(component.getUserNameErrorMessage()).toBe('Укажи имя пользователя.');
    expect(component.getEmailErrorMessage()).toBeNull();
    expect(component.getPasswordErrorMessage()).toBeNull();
  });

  it('maps duplicate userName errors to the userName control', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => ({
        message: 'User userName already exists',
        status: 409
      }))
    );

    const fixture = TestBed.createComponent(UserAdd);
    const component = fixture.componentInstance as unknown as UserAddComponentApi;

    component.form.setValue({
      userName: 'Редактор',
      email: 'editor@example.com',
      password: 'secret-pass',
      role: Role.User
    });

    await component.submit();

    expect(component.userNameControl.getError('api')).toBe(
      'Пользователь с таким именем уже существует.'
    );
    expect(component.submitErrorMessage()).toBeNull();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('shows a generic submit error and clears field api errors after input changes', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => new Error('backend unavailable'))
    );

    const fixture = TestBed.createComponent(UserAdd);
    const component = fixture.componentInstance as unknown as UserAddComponentApi;

    component.form.setValue({
      userName: 'Editor',
      email: 'editor@example.com',
      password: 'secret-pass',
      role: Role.Admin
    });

    await component.submit();

    expect(component.submitErrorMessage()).toBe('backend unavailable');
    expect(component.isSubmitting()).toBe(false);

    component.emailControl.setErrors({ api: 'duplicate' });
    component.emailControl.setValue('next@example.com');

    expect(component.emailControl.getError('api')).toBeNull();
    expect(component.submitErrorMessage()).toBeNull();
  });
});
