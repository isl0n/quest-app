import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, map } from 'rxjs';

import {
  AdminUpdateUserDocument,
  Role
} from '@quest-app/web-data-access-gql';
import {
  QaCardComponent,
  QaErrorBlockComponent,
  QaLoadingBlockComponent,
  QaNotFoundBlockComponent,
  QaPageHeaderComponent,
  QaToastService
} from '@quest-app/web-ui';

import { UserDetailsStore } from '../../data-access/user-details.store';
import {
  isAdminNotFoundError,
  resolveAdminUserDuplicateError,
  toAdminActionErrorMessage
} from '../../util/admin-form-error.utils';

interface UserEditForm {
  userName: FormControl<string>;
  email: FormControl<string>;
  role: FormControl<Role>;
}

type ControlErrorKey = 'required' | 'email' | 'api';

@Component({
  selector: 'qa-user-edit',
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
    QaErrorBlockComponent,
    QaLoadingBlockComponent,
    QaNotFoundBlockComponent,
    QaPageHeaderComponent
  ],
  templateUrl: './user-edit.html',
  styleUrl: './user-edit.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserEdit {
  protected readonly Role = Role;

  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  private readonly toast = inject(QaToastService);

  protected readonly store = inject(UserDetailsStore);
  protected readonly userId = toSignal(
    this.route.paramMap.pipe(map((paramMap) => paramMap.get('id') ?? '')),
    {
      initialValue: this.route.snapshot.paramMap.get('id') ?? ''
    }
  );
  protected readonly isSubmitting = signal(false);
  protected readonly submitErrorMessage = signal<string | null>(null);

  protected readonly form = new FormGroup<UserEditForm>({
    userName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email]
    }),
    role: new FormControl(Role.User, {
      nonNullable: true
    })
  });
  protected readonly userNameControl = this.form.controls.userName;
  protected readonly emailControl = this.form.controls.email;
  protected readonly roleControl = this.form.controls.role;
  protected readonly roleValue = toSignal(this.roleControl.valueChanges, {
    initialValue: this.roleControl.value
  });
  protected readonly roleLabel = computed(() =>
    this.roleValue() === Role.Admin ? 'Администратор' : 'Пользователь'
  );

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

    this.roleControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.submitErrorMessage.set(null);
      });

    effect(() => {
      const userId = this.userId();

      untracked(() => {
        this.submitErrorMessage.set(null);
        this.clearApiErrors();

        if (!userId) {
          this.store.reset();
          this.resetForm();
          return;
        }

        void this.store.load(userId);
      });
    });

    effect(() => {
      const isReady = this.store.isReady();
      const user = this.store.user();

      if (!isReady || !user) {
        return;
      }

      untracked(() => {
        this.form.setValue({
          userName: user.userName,
          email: user.email,
          role: user.role
        });
        this.form.markAsPristine();
      });
    });
  }

  protected reload(): void {
    this.submitErrorMessage.set(null);
    this.clearApiErrors();
    void this.store.reload();
  }

  protected async submit(): Promise<void> {
    const user = this.store.user();

    if (!user || this.store.isLoading() || this.isSubmitting()) {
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
    const role = this.roleControl.value;

    if (!userName) {
      this.setControlApiError(this.userNameControl, 'Укажи имя пользователя.');
      return;
    }

    if (!email) {
      this.setControlApiError(this.emailControl, 'Укажи email.');
      return;
    }

    this.isSubmitting.set(true);

    try {
      const result = await firstValueFrom(
        this.apollo.mutate({
          mutation: AdminUpdateUserDocument,
          variables: {
            input: {
              id: user.id,
              userName,
              email,
              role
            }
          }
        })
      );

      const updatedUser = result.data?.adminUpdateUser;

      if (!updatedUser) {
        throw new Error('Не удалось получить обновлённые данные пользователя.');
      }

      this.toast.success(
        `Данные пользователя «${updatedUser.userName}» сохранены.`
      );
      await this.router.navigate(['/users', updatedUser.id]);
    } catch (error) {
      const duplicateError = resolveAdminUserDuplicateError(error);

      if (duplicateError?.field === 'email') {
        this.setControlApiError(this.emailControl, duplicateError.message);
        return;
      }

      if (duplicateError?.field === 'userName') {
        this.setControlApiError(this.userNameControl, duplicateError.message);
        return;
      }

      if (isAdminNotFoundError(error)) {
        await this.store.load(user.id);
        return;
      }

      this.submitErrorMessage.set(
        duplicateError?.message ??
          toAdminActionErrorMessage(
            error,
            'Не удалось сохранить пользователя. Проверь данные и попробуй ещё раз.'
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

  private resetForm(): void {
    this.form.reset({
      userName: '',
      email: '',
      role: Role.User
    });
    this.form.markAsPristine();
  }

  private clearApiErrors(): void {
    this.clearControlApiError(this.userNameControl);
    this.clearControlApiError(this.emailControl);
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
