import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { Router, RouterLink } from '@angular/router';

import {
  AdminCreateUserDocument,
  Role
} from '@quest-app/web-data-access-gql';
import {
  QaCardComponent,
  QaPageHeaderComponent,
  QaToastService
} from '@quest-app/web-ui';

import {
  resolveAdminCreateUserDuplicateError,
  toAdminActionErrorMessage
} from '../../util/admin-form-error.utils';

interface UserAddForm {
  userName: FormControl<string>;
  email: FormControl<string>;
  password: FormControl<string>;
  role: FormControl<Role>;
}

type ControlErrorKey = 'required' | 'email' | 'api';

@Component({
  selector: 'qa-user-add',
  standalone: true,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    QaCardComponent,
    QaPageHeaderComponent
  ],
  templateUrl: './user-add.html',
  styleUrl: './user-add.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserAdd {
  protected readonly Role = Role;

  private readonly destroyRef = inject(DestroyRef);
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  private readonly toast = inject(QaToastService);

  protected readonly hidePassword = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly submitErrorMessage = signal<string | null>(null);

  protected readonly form = new FormGroup<UserAddForm>({
    userName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email]
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    role: new FormControl(Role.User, {
      nonNullable: true
    })
  });
  protected readonly userNameControl = this.form.controls.userName;
  protected readonly emailControl = this.form.controls.email;
  protected readonly passwordControl = this.form.controls.password;
  protected readonly roleControl = this.form.controls.role;

  constructor() {
    this.userNameControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.clearControlApiError(this.userNameControl);
        this.submitErrorMessage.set(null);
      });

    this.emailControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.clearControlApiError(this.emailControl);
        this.submitErrorMessage.set(null);
      });

    this.passwordControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.clearControlApiError(this.passwordControl);
        this.submitErrorMessage.set(null);
      });
  }

  protected togglePasswordVisibility(): void {
    this.hidePassword.update((value) => !value);
  }

  protected async submit(): Promise<void> {
    if (this.isSubmitting()) {
      return;
    }

    this.clearApiErrors();
    this.submitErrorMessage.set(null);
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    const userName = this.userNameControl.value.trim();
    const email = this.emailControl.value.trim();
    const password = this.passwordControl.value.trim();

    if (!userName) {
      this.setControlApiError(this.userNameControl, 'Укажи имя пользователя.');
      return;
    }

    if (!email) {
      this.setControlApiError(this.emailControl, 'Укажи email.');
      return;
    }

    if (!password) {
      this.setControlApiError(this.passwordControl, 'Укажи пароль.');
      return;
    }

    this.isSubmitting.set(true);

    try {
      const result = await firstValueFrom(
        this.apollo.mutate({
          mutation: AdminCreateUserDocument,
          variables: {
            input: {
              userName,
              email,
              password,
              role: this.roleControl.value
            }
          }
        })
      );

      const createdUser = result.data?.adminCreateUser;

      if (!createdUser) {
        throw new Error('Не удалось получить данные созданного пользователя.');
      }

      this.toast.success(`Пользователь «${createdUser.userName}» добавлен.`);
      await this.router.navigate(['/users', createdUser.id]);
    } catch (error) {
      const duplicateError = resolveAdminCreateUserDuplicateError(error);

      if (duplicateError?.field === 'email') {
        this.setControlApiError(this.emailControl, duplicateError.message);
        return;
      }

      if (duplicateError?.field === 'userName') {
        this.setControlApiError(this.userNameControl, duplicateError.message);
        return;
      }

      this.submitErrorMessage.set(
        duplicateError?.message ??
          toAdminActionErrorMessage(
            error,
            'Не удалось создать пользователя. Проверь данные и попробуй ещё раз.'
          )
      );
    } finally {
      this.isSubmitting.set(false);
    }
  }

  protected getUserNameErrorMessage(): string | null {
    return this.getControlErrorMessage(this.userNameControl, {
      required: 'Укажи имя пользователя.'
    });
  }

  protected getEmailErrorMessage(): string | null {
    return this.getControlErrorMessage(this.emailControl, {
      required: 'Укажи email.',
      email: 'Укажи корректный email.'
    });
  }

  protected getPasswordErrorMessage(): string | null {
    return this.getControlErrorMessage(this.passwordControl, {
      required: 'Укажи пароль.'
    });
  }

  private clearApiErrors(): void {
    this.clearControlApiError(this.userNameControl);
    this.clearControlApiError(this.emailControl);
    this.clearControlApiError(this.passwordControl);
  }

  private clearControlApiError(control: AbstractControl): void {
    const errors = control.errors;

    if (!errors || !('api' in errors)) {
      return;
    }

    const nextErrors = { ...errors };
    delete nextErrors['api'];

    control.setErrors(Object.keys(nextErrors).length > 0 ? nextErrors : null);
  }

  private setControlApiError(
    control: AbstractControl,
    message: string
  ): void {
    control.setErrors({
      ...(control.errors ?? {}),
      api: message
    });
    control.markAsTouched();
  }

  private getControlErrorMessage(
    control: AbstractControl,
    messages: Partial<Record<ControlErrorKey, string>>
  ): string | null {
    if (!control.touched || !control.errors) {
      return null;
    }

    if (control.hasError('api')) {
      return control.getError('api') as string;
    }

    if (control.hasError('required')) {
      return messages.required ?? 'Поле обязательно.';
    }

    if (control.hasError('email')) {
      return messages.email ?? 'Укажи корректное значение.';
    }

    return null;
  }
}
