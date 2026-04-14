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
import { Router, RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';

import {
  QuestCreateDocument
} from '@quest-app/web-data-access-gql';
import {
  QaCardComponent,
  QaPageHeaderComponent,
  QaToastService
} from '@quest-app/web-ui';

import {
  resolveQuestCreateDuplicateError,
  toGraphQlErrorMessage
} from '../../util/apollo-error.utils';

interface QuestAddForm {
  title: FormControl<string>;
  description: FormControl<string>;
}

type ControlErrorKey = 'required' | 'api';

@Component({
  selector: 'qa-quest-add',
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
  templateUrl: './quest-add.html',
  styleUrl: './quest-add.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuestAdd {
  private readonly destroyRef = inject(DestroyRef);
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  private readonly toast = inject(QaToastService);

  protected readonly isSubmitting = signal(false);
  protected readonly submitErrorMessage = signal<string | null>(null);

  protected readonly form = new FormGroup<QuestAddForm>({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  });
  protected readonly titleControl = this.form.controls.title;
  protected readonly descriptionControl = this.form.controls.description;

  constructor() {
    this.titleControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.clearControlApiError(this.titleControl);
        this.submitErrorMessage.set(null);
      });

    this.descriptionControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.clearControlApiError(this.descriptionControl);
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

    const title = this.titleControl.value.trim();
    const description = this.descriptionControl.value.trim();

    if (!title) {
      this.setControlApiError(this.titleControl, 'Укажи название квеста.');
      return;
    }

    if (!description) {
      this.setControlApiError(this.descriptionControl, 'Укажи описание квеста.');
      return;
    }

    this.isSubmitting.set(true);

    try {
      const result = await firstValueFrom(
        this.apollo.mutate({
          mutation: QuestCreateDocument,
          variables: {
            input: {
              title,
              description
            }
          }
        })
      );

      const createdQuest = result.data?.questCreate;

      if (!createdQuest) {
        throw new Error('Не удалось получить данные созданного квеста.');
      }

      this.toast.success(`Квест «${createdQuest.title}» сохранён как черновик.`);
      await this.router.navigate(['/quests', createdQuest.id]);
    } catch (error) {
      const duplicateError = resolveQuestCreateDuplicateError(error);

      if (duplicateError?.field === 'title') {
        this.setControlApiError(this.titleControl, duplicateError.message);
        return;
      }

      this.submitErrorMessage.set(
        duplicateError?.message ??
          toGraphQlErrorMessage(
            error,
            'Не удалось создать квест. Проверь данные и попробуй ещё раз.'
          )
      );
    } finally {
      this.isSubmitting.set(false);
    }
  }

  protected getTitleErrorMessage(): string | null {
    return this.getControlErrorMessage(this.titleControl, {
      required: 'Укажи название квеста.'
    });
  }

  protected getDescriptionErrorMessage(): string | null {
    return this.getControlErrorMessage(this.descriptionControl, {
      required: 'Укажи описание квеста.'
    });
  }

  private clearApiErrors(): void {
    this.clearControlApiError(this.titleControl);
    this.clearControlApiError(this.descriptionControl);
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

    return null;
  }
}
