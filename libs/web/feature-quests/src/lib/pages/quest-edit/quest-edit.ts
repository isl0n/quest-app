import { DatePipe } from '@angular/common';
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
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, map } from 'rxjs';

import {
  QuestDocument,
  QuestUpdateDocument,
  type QuestQuery
} from '@quest-app/web-data-access-gql';
import {
  QaCardComponent,
  QaErrorBlockComponent,
  QaLoadingBlockComponent,
  QaNotFoundBlockComponent,
  QaPageHeaderComponent,
  QaToastService
} from '@quest-app/web-ui';

import { QuestContentEditorStore } from '../../data-access/quest-content-editor.store';
import {
  isNotFoundGraphQlError,
  resolveQuestUpdateDuplicateError,
  toGraphQlErrorMessage
} from '../../util/apollo-error.utils';
import { QuestContentEditorSectionComponent } from '../../ui/quest-content-editor-section/quest-content-editor-section';

interface QuestEditForm {
  title: FormControl<string>;
  description: FormControl<string>;
  isDraft: FormControl<boolean>;
}

type ControlErrorKey = 'required' | 'min' | 'api';
type QuestDetails = QuestQuery['quest'];

interface PublishReadinessIssue {
  id: string;
  title: string;
  details: string;
}

@Component({
  selector: 'qa-quest-edit',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    QaCardComponent,
    QaErrorBlockComponent,
    QaLoadingBlockComponent,
    QaNotFoundBlockComponent,
    QaPageHeaderComponent,
    QuestContentEditorSectionComponent
  ],
  templateUrl: './quest-edit.html',
  styleUrl: './quest-edit.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [QuestContentEditorStore]
})
export class QuestEdit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  private readonly toast = inject(QaToastService);

  protected readonly contentStore = inject(QuestContentEditorStore);

  private loadRequestId = 0;

  protected readonly questId = toSignal(
    this.route.paramMap.pipe(map((paramMap) => paramMap.get('id') ?? '')),
    {
      initialValue: this.route.snapshot.paramMap.get('id') ?? ''
    }
  );
  protected readonly quest = signal<QuestDetails | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly isNotFound = signal(false);
  protected readonly loadErrorMessage = signal<string | null>(null);
  protected readonly submitErrorMessage = signal<string | null>(null);
  protected readonly form = new FormGroup<QuestEditForm>({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    isDraft: new FormControl(true, {
      nonNullable: true
    })
  });
  protected readonly titleControl = this.form.controls.title;
  protected readonly descriptionControl = this.form.controls.description;
  protected readonly isDraftControl = this.form.controls.isDraft;
  protected readonly isDraftValue = toSignal(this.isDraftControl.valueChanges, {
    initialValue: this.isDraftControl.value
  });
  protected readonly publicationStateLabel = computed(() =>
    this.isDraftValue() ? 'Черновик' : 'Опубликован'
  );
  protected readonly publishReadinessIssues = computed<
    PublishReadinessIssue[]
  >(() => {
    if (!this.contentStore.isReady()) {
      return [];
    }

    const items = this.contentStore.items();
    const issues: PublishReadinessIssue[] = [];

    if (items.length === 0) {
      issues.push({
        id: 'quest-without-questions',
        title: 'В квесте пока нет ни одного вопроса.',
        details:
          'Добавьте хотя бы один вопрос, иначе после публикации пользователь увидит пустой сценарий прохождения.'
      });
    }

    for (const item of items) {
      if (item.answerCount === 0) {
        issues.push({
          id: `${item.question.id}-without-answers`,
          title: `Вопрос #${item.question.order} пока без ответов.`,
          details: `Проверьте вопрос «${item.question.text}» и добавьте варианты ответа.`
        });
        continue;
      }

      if (item.correctAnswerCount === 0) {
        issues.push({
          id: `${item.question.id}-without-correct-answers`,
          title: `У вопроса #${item.question.order} нет правильных ответов.`,
          details: `Проверьте вопрос «${item.question.text}» и отметьте хотя бы один правильный ответ.`
        });
      }
    }

    return issues;
  });
  protected readonly publishReadinessTone = computed<
    'pending' | 'warning' | 'ready'
  >(() => {
    if (!this.contentStore.isReady()) {
      return 'pending';
    }

    return this.publishReadinessIssues().length > 0 ? 'warning' : 'ready';
  });
  protected readonly publishReadinessTitle = computed(() => {
    const tone = this.publishReadinessTone();

    if (tone === 'pending') {
      if (this.contentStore.hasError()) {
        return 'Проверки публикации недоступны';
      }

      return 'Проверяем содержимое перед публикацией';
    }

    if (tone === 'ready') {
      return 'Базовые проверки содержания пройдены';
    }

    return this.isDraftValue()
      ? 'Перед публикацией нужно доработать содержимое'
      : 'У опубликованного квеста есть замечания по содержимому';
  });
  protected readonly publishReadinessDescription = computed(() => {
    const tone = this.publishReadinessTone();

    if (tone === 'pending') {
      return this.contentStore.hasError()
        ? 'Секция вопросов и ответов сейчас не загрузилась. Сначала восстановите её, чтобы увидеть проверки полноты квеста.'
        : 'Как только загрузятся вопросы и ответы, здесь появятся предупреждения о пустом квесте и проблемных вопросах.';
    }

    if (tone === 'ready') {
      return 'Сейчас у квеста есть вопросы, у каждого вопроса есть ответы, и хотя бы один ответ в каждом вопросе отмечен как правильный.';
    }

    return this.isDraftValue()
      ? 'Сохранение не блокируется автоматически, но перед публикацией лучше исправить замечания ниже.'
      : 'Квест уже доступен для прохождения, поэтому замечания стоит устранить как можно быстрее.';
  });
  protected readonly publishReadinessIcon = computed(() => {
    const tone = this.publishReadinessTone();

    if (tone === 'ready') {
      return 'task_alt';
    }

    if (tone === 'warning') {
      return 'warning';
    }

    return this.contentStore.hasError() ? 'sync_problem' : 'rule';
  });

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

    this.isDraftControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.submitErrorMessage.set(null);
      });

    effect(() => {
      const questId = this.questId();

      untracked(() => {
        this.contentStore.setQuestId(questId);

        if (!questId) {
          this.resetState();
          this.isLoading.set(false);
          this.isNotFound.set(true);
          return;
        }

        void this.loadQuest(questId);
        void this.contentStore.load();
      });
    });
  }

  protected reload(): void {
    const questId = this.questId();

    if (!questId) {
      return;
    }

    void this.loadQuest(questId);
    void this.contentStore.reload();
  }

  protected async submit(): Promise<void> {
    const quest = this.quest();

    if (!quest || this.isLoading() || this.isSubmitting()) {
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
    const isDraft = this.isDraftControl.value;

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
          mutation: QuestUpdateDocument,
          variables: {
            id: quest.id,
            input: {
              title,
              description,
              isDraft
            }
          }
        })
      );

      const updatedQuest = result.data?.questUpdate;

      if (!updatedQuest) {
        throw new Error('Не удалось получить обновлённые данные квеста.');
      }

      if (quest.isDraft && !updatedQuest.isDraft) {
        this.toast.success(`Квест «${updatedQuest.title}» опубликован и доступен пользователям.`);
      } else if (!quest.isDraft && updatedQuest.isDraft) {
        this.toast.success(`Квест «${updatedQuest.title}» сохранён как черновик.`);
      } else {
        this.toast.success(`Изменения в квесте «${updatedQuest.title}» сохранены.`);
      }

      await this.router.navigate(['/quests', updatedQuest.id]);
    } catch (error) {
      const duplicateError = resolveQuestUpdateDuplicateError(error);

      if (duplicateError?.field === 'title') {
        this.setControlApiError(this.titleControl, duplicateError.message);
        return;
      }

      if (isNotFoundGraphQlError(error)) {
        this.handleContentQuestMissing();
        return;
      }

      this.submitErrorMessage.set(
        duplicateError?.message ??
          toGraphQlErrorMessage(
            error,
            'Не удалось сохранить квест. Проверь данные и попробуй ещё раз.'
          )
      );
    } finally {
      this.isSubmitting.set(false);
    }
  }

  protected handleContentQuestMissing(): void {
    this.contentStore.reset();
    this.quest.set(null);
    this.isLoading.set(false);
    this.isNotFound.set(true);
    this.loadErrorMessage.set(null);
    this.submitErrorMessage.set(null);
    this.clearApiErrors();
    this.resetForm();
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

  private async loadQuest(questId: string): Promise<void> {
    const requestId = ++this.loadRequestId;

    this.isLoading.set(true);
    this.isNotFound.set(false);
    this.loadErrorMessage.set(null);
    this.submitErrorMessage.set(null);
    this.quest.set(null);
    this.clearApiErrors();

    try {
      const result = await firstValueFrom(
        this.apollo.query({
          query: QuestDocument,
          variables: { id: questId },
          fetchPolicy: 'network-only'
        })
      );

      if (requestId !== this.loadRequestId) {
        return;
      }

      const quest = result.data?.quest;

      if (!quest) {
        throw new Error('Не удалось получить данные квеста.');
      }

      this.quest.set(quest);
      this.form.setValue(
        {
          title: quest.title,
          description: quest.description,
          isDraft: quest.isDraft
        },
        { emitEvent: false }
      );
      this.form.markAsPristine();
    } catch (error) {
      if (requestId !== this.loadRequestId) {
        return;
      }

      this.resetForm();

      if (isNotFoundGraphQlError(error)) {
        this.isNotFound.set(true);
        return;
      }

      this.loadErrorMessage.set(
        toGraphQlErrorMessage(
          error,
          'Не удалось загрузить квест. Попробуйте обновить страницу.'
        )
      );
    } finally {
      if (requestId === this.loadRequestId) {
        this.isLoading.set(false);
      }
    }
  }

  private resetState(): void {
    this.quest.set(null);
    this.isNotFound.set(false);
    this.loadErrorMessage.set(null);
    this.submitErrorMessage.set(null);
    this.clearApiErrors();
    this.resetForm();
  }

  private resetForm(): void {
    this.form.reset(
      {
        title: '',
        description: '',
        isDraft: true
      },
      { emitEvent: false }
    );
    this.form.markAsPristine();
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

    if (control.hasError('min')) {
      return messages.min ?? 'Значение меньше допустимого.';
    }

    return null;
  }
}
