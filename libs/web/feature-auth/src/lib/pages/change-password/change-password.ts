import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';

import {
  ChangeMyPasswordDocument,
  type ChangeMyPasswordMutationVariables,
} from '@quest-app/web-data-access-gql';
import {
  QaCardComponent,
  QaPageHeaderComponent,
  QaToastService,
} from '@quest-app/web-ui';

interface ChangePasswordForm {
  currentPassword: FormControl<string>;
  newPassword: FormControl<string>;
  confirmPassword: FormControl<string>;
}

type ControlErrorKey = 'required' | 'mismatch' | 'api';
type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null;
}

function collectErrorMessages(error: unknown): string[] {
  const messages = new Set<string>();

  const visit = (value: unknown): void => {
    if (typeof value === 'string') {
      const normalized = value.trim();

      if (normalized) {
        messages.add(normalized);
      }

      return;
    }

    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    if (!isRecord(value)) {
      return;
    }

    if (typeof value['message'] === 'string') {
      const normalized = value['message'].trim();

      if (normalized) {
        messages.add(normalized);
      }
    }

    visit(value['errors']);
    visit(value['graphQLErrors']);
    visit(value['networkError']);
    visit(value['result']);
    visit(value['extensions']);
    visit(value['cause']);
  };

  visit(error);

  return [...messages];
}

function collectErrorCodes(error: unknown): string[] {
  const codes = new Set<string>();

  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    if (!isRecord(value)) {
      return;
    }

    if (typeof value['code'] === 'string') {
      codes.add(value['code']);
    }

    visit(value['errors']);
    visit(value['graphQLErrors']);
    visit(value['networkError']);
    visit(value['result']);
    visit(value['extensions']);
    visit(value['cause']);
  };

  visit(error);

  return [...codes];
}

function collectStatusCodes(error: unknown): number[] {
  const statuses = new Set<number>();

  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    if (!isRecord(value)) {
      return;
    }

    if (typeof value['status'] === 'number') {
      statuses.add(value['status']);
    }

    if (typeof value['statusCode'] === 'number') {
      statuses.add(value['statusCode']);
    }

    visit(value['http']);
    visit(value['errors']);
    visit(value['graphQLErrors']);
    visit(value['networkError']);
    visit(value['result']);
    visit(value['extensions']);
    visit(value['cause']);
  };

  visit(error);

  return [...statuses];
}

function isInvalidCurrentPasswordError(error: unknown): boolean {
  const messages = collectErrorMessages(error).map((message) =>
    message.toLowerCase()
  );
  const codes = collectErrorCodes(error);
  const statuses = collectStatusCodes(error);

  if (codes.includes('UNAUTHENTICATED') || statuses.includes(401)) {
    return true;
  }

  return messages.some(
    (message) =>
      message.includes('invalid current password') ||
      message.includes('текущий пароль')
  );
}

function toChangePasswordErrorMessage(error: unknown): string {
  if (isInvalidCurrentPasswordError(error)) {
    return 'Текущий пароль указан неверно.';
  }

  return 'Не удалось обновить пароль. Попробуйте ещё раз.';
}

@Component({
  selector: 'qa-change-password',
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
    QaPageHeaderComponent,
  ],
  templateUrl: './change-password.html',
  styleUrl: './change-password.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePassword {
  private readonly destroyRef = inject(DestroyRef);
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  private readonly toast = inject(QaToastService);

  protected readonly isSubmitting = signal(false);
  protected readonly submitErrorMessage = signal<string | null>(null);
  protected readonly hideCurrentPassword = signal(true);
  protected readonly hideNewPassword = signal(true);
  protected readonly hideConfirmPassword = signal(true);

  protected readonly form = new FormGroup<ChangePasswordForm>({
    currentPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    newPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    confirmPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  protected readonly currentPasswordControl = this.form.controls.currentPassword;
  protected readonly newPasswordControl = this.form.controls.newPassword;
  protected readonly confirmPasswordControl = this.form.controls.confirmPassword;

  protected readonly isBusy = computed(
    () => this.form.disabled || this.isSubmitting()
  );

  constructor() {
    this.currentPasswordControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.clearControlApiError(this.currentPasswordControl);
        this.submitErrorMessage.set(null);
      });

    this.newPasswordControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.clearControlApiError(this.newPasswordControl);
        this.clearControlApiError(this.confirmPasswordControl);
        this.submitErrorMessage.set(null);
      });

    this.confirmPasswordControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.clearControlApiError(this.confirmPasswordControl);
        this.submitErrorMessage.set(null);
      });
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

    const currentPassword = this.currentPasswordControl.value;
    const newPassword = this.newPasswordControl.value;
    const confirmPassword = this.confirmPasswordControl.value;

    if (!currentPassword.trim()) {
      this.setControlApiError(
        this.currentPasswordControl,
        'Укажи текущий пароль.'
      );
      return;
    }

    if (!newPassword.trim()) {
      this.setControlApiError(this.newPasswordControl, 'Укажи новый пароль.');
      return;
    }

    if (newPassword !== confirmPassword) {
      this.setControlApiError(
        this.confirmPasswordControl,
        'Пароли не совпадают.'
      );
      return;
    }

    this.isSubmitting.set(true);

    try {
      const result = await firstValueFrom(
        this.apollo.mutate({
          mutation: ChangeMyPasswordDocument,
          variables: {
            input: {
              currentPassword,
              newPassword,
            },
          } satisfies ChangeMyPasswordMutationVariables,
        })
      );

      if (!result.data?.changeMyPassword) {
        throw new Error('Не удалось обновить пароль.');
      }

      this.toast.success('Пароль обновлён.');
      this.form.reset({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      await this.router.navigate(['/profile']);
    } catch (error) {
      const message = toChangePasswordErrorMessage(error);

      if (isInvalidCurrentPasswordError(error)) {
        this.setControlApiError(this.currentPasswordControl, message);
        return;
      }

      this.submitErrorMessage.set(message);
    } finally {
      this.isSubmitting.set(false);
    }
  }

  protected toggleCurrentPasswordVisibility(): void {
    this.hideCurrentPassword.update((value) => !value);
  }

  protected toggleNewPasswordVisibility(): void {
    this.hideNewPassword.update((value) => !value);
  }

  protected toggleConfirmPasswordVisibility(): void {
    this.hideConfirmPassword.update((value) => !value);
  }

  protected getCurrentPasswordErrorMessage(): string | null {
    return this.getControlErrorMessage(this.currentPasswordControl, {
      required: 'Укажи текущий пароль.',
      api: 'Текущий пароль указан неверно.',
    });
  }

  protected getNewPasswordErrorMessage(): string | null {
    return this.getControlErrorMessage(this.newPasswordControl, {
      required: 'Укажи новый пароль.',
      api: 'Укажи новый пароль.',
    });
  }

  protected getConfirmPasswordErrorMessage(): string | null {
    return this.getControlErrorMessage(this.confirmPasswordControl, {
      required: 'Повторите новый пароль.',
      mismatch: 'Пароли не совпадают.',
      api: 'Пароли не совпадают.',
    });
  }

  private clearApiErrors(): void {
    this.clearControlApiError(this.currentPasswordControl);
    this.clearControlApiError(this.newPasswordControl);
    this.clearControlApiError(this.confirmPasswordControl);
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

  private setControlApiError(control: AbstractControl, message: string): void {
    control.setErrors({
      ...(control.errors ?? {}),
      api: message,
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

    if ('api' in control.errors) {
      return String(control.errors['api']);
    }

    if ('mismatch' in control.errors && messages.mismatch) {
      return messages.mismatch;
    }

    if ('required' in control.errors && messages.required) {
      return messages.required;
    }

    return null;
  }
}
