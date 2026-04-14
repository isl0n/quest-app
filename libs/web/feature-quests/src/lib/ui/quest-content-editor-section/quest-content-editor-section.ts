import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  ViewChild,
  afterNextRender,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  Validators
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { firstValueFrom } from 'rxjs';

import type {
  AnswerAdminFieldsFragment,
  QuestQuery,
  QuestionAdminFieldsFragment
} from '@quest-app/web-data-access-gql';
import {
  QaCardComponent,
  QaEmptyStateComponent,
  QaErrorBlockComponent,
  QaLoadingBlockComponent,
  QaToastService
} from '@quest-app/web-ui';

import {
  QuestContentEditorStore,
  type QuestContentEditorQuestionViewModel
} from '../../data-access/quest-content-editor.store';
import {
  isNotFoundGraphQlError,
  toGraphQlErrorMessage
} from '../../util/apollo-error.utils';
import {
  AnswerDeleteDialogComponent,
  type AnswerDeleteDialogData
} from '../answer-delete-dialog/answer-delete-dialog';
import {
  QuestionDeleteDialogComponent,
  type QuestionDeleteDialogData
} from '../question-delete-dialog/question-delete-dialog';
import { CreateAnswerPanelComponent } from './create-answer-panel/create-answer-panel';
import { CreateQuestionPanelComponent } from './create-question-panel/create-question-panel';
import { QuestionRowComponent } from './question-row/question-row';

interface QuestionCreateForm {
  text: FormControl<string>;
  order: FormControl<number>;
}

interface QuestionUpdateForm {
  text: FormControl<string>;
  order: FormControl<number>;
}

interface AnswerCreateForm {
  text: FormControl<string>;
  isCorrect: FormControl<boolean>;
}

interface AnswerUpdateForm {
  text: FormControl<string>;
  isCorrect: FormControl<boolean>;
}

type ControlErrorKey = 'required' | 'min' | 'api';

@Component({
  selector: 'qa-quest-content-editor-section',
  standalone: true,
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    QaCardComponent,
    QaEmptyStateComponent,
    QaErrorBlockComponent,
    QaLoadingBlockComponent,
    CreateQuestionPanelComponent,
    QuestionRowComponent
  ],
  templateUrl: './quest-content-editor-section.html',
  styleUrl: './quest-content-editor-section.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuestContentEditorSectionComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(QaToastService);

  protected readonly contentStore = inject(QuestContentEditorStore);

  readonly quest = input.required<NonNullable<QuestQuery['quest']>>();
  readonly isPageSubmitting = input.required<boolean>();
  readonly questMissing = output<void>();

  @ViewChild(CreateQuestionPanelComponent)
  private questionCreatePanel?: CreateQuestionPanelComponent;

  @ViewChild(CreateAnswerPanelComponent)
  private answerCreatePanel?: CreateAnswerPanelComponent;

  protected readonly isQuestionCreatePanelOpen = signal(false);
  protected readonly editingQuestionId = signal<string | null>(null);
  protected readonly answerCreateQuestionId = signal<string | null>(null);
  protected readonly editingAnswerId = signal<string | null>(null);
  protected readonly isQuestionSubmitting = signal(false);
  protected readonly isQuestionUpdating = signal(false);
  protected readonly isAnswerSubmitting = signal(false);
  protected readonly isAnswerUpdating = signal(false);
  protected readonly deletingQuestionId = signal<string | null>(null);
  protected readonly deletingAnswerId = signal<string | null>(null);
  protected readonly questionSubmitErrorMessage = signal<string | null>(null);
  protected readonly questionUpdateSubmitErrorMessage = signal<string | null>(
    null
  );
  protected readonly answerSubmitErrorMessage = signal<string | null>(null);
  protected readonly answerUpdateSubmitErrorMessage = signal<string | null>(
    null
  );
  protected readonly questionCreateForm = new FormGroup<QuestionCreateForm>({
    text: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    order: new FormControl(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)]
    })
  });
  protected readonly questionTextControl = this.questionCreateForm.controls.text;
  protected readonly questionOrderControl =
    this.questionCreateForm.controls.order;
  protected readonly questionUpdateForm = new FormGroup<QuestionUpdateForm>({
    text: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    order: new FormControl(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)]
    })
  });
  protected readonly questionUpdateTextControl =
    this.questionUpdateForm.controls.text;
  protected readonly questionUpdateOrderControl =
    this.questionUpdateForm.controls.order;
  protected readonly answerCreateForm = new FormGroup<AnswerCreateForm>({
    text: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    isCorrect: new FormControl(false, {
      nonNullable: true
    })
  });
  protected readonly answerTextControl = this.answerCreateForm.controls.text;
  protected readonly answerIsCorrectControl =
    this.answerCreateForm.controls.isCorrect;
  protected readonly answerUpdateForm = new FormGroup<AnswerUpdateForm>({
    text: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    isCorrect: new FormControl(false, {
      nonNullable: true
    })
  });
  protected readonly answerUpdateTextControl =
    this.answerUpdateForm.controls.text;
  protected readonly answerUpdateIsCorrectControl =
    this.answerUpdateForm.controls.isCorrect;

  constructor() {
    this.questionTextControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!this.isQuestionCreatePanelOpen()) {
          return;
        }

        this.questionSubmitErrorMessage.set(null);
        this.questionCreateForm.markAsDirty();
      });

    this.questionOrderControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!this.isQuestionCreatePanelOpen()) {
          return;
        }

        this.questionSubmitErrorMessage.set(null);
        this.questionCreateForm.markAsDirty();
      });

    this.questionUpdateTextControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!this.editingQuestionId()) {
          return;
        }

        this.questionUpdateSubmitErrorMessage.set(null);
        this.questionUpdateForm.markAsDirty();
      });

    this.questionUpdateOrderControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!this.editingQuestionId()) {
          return;
        }

        this.questionUpdateSubmitErrorMessage.set(null);
        this.questionUpdateForm.markAsDirty();
      });

    this.answerTextControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!this.answerCreateQuestionId()) {
          return;
        }

        this.answerSubmitErrorMessage.set(null);
        this.answerCreateForm.markAsDirty();
      });

    this.answerIsCorrectControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!this.answerCreateQuestionId()) {
          return;
        }

        this.answerSubmitErrorMessage.set(null);
        this.answerCreateForm.markAsDirty();
      });

    this.answerUpdateTextControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!this.editingAnswerId()) {
          return;
        }

        this.answerUpdateSubmitErrorMessage.set(null);
        this.answerUpdateForm.markAsDirty();
      });

    this.answerUpdateIsCorrectControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!this.editingAnswerId()) {
          return;
        }

        this.answerUpdateSubmitErrorMessage.set(null);
        this.answerUpdateForm.markAsDirty();
      });
  }

  protected reload(): void {
    void this.contentStore.reload();
  }

  protected hasExpandedQuestions(): boolean {
    return this.contentStore.items().some((item) => item.isExpanded);
  }

  protected nextQuestionOrder(): number {
    const items = this.contentStore.items();

    if (items.length === 0) {
      return 1;
    }

    return Math.max(...items.map((item) => item.question.order)) + 1;
  }

  protected createQuestionActionLabel(): string {
    if (this.isQuestionCreatePanelOpen()) {
      return 'Скрыть форму вопроса';
    }

    return this.contentStore.questionCount() > 0
      ? 'Создать вопрос'
      : 'Создать первый вопрос';
  }

  protected toggleQuestion(questionId: string): void {
    const questionItem = this.contentStore
      .items()
      .find((item) => item.question.id === questionId);

    if (questionItem?.isExpanded) {
      if (this.editingQuestionId() === questionId) {
        this.cancelQuestionEdit();
      }

      if (this.answerCreateQuestionId() === questionId) {
        this.closeAnswerCreatePanel();
      }

      if (
        this.editingAnswerId() &&
        questionItem.answers.some((answer) => answer.id === this.editingAnswerId())
      ) {
        this.cancelAnswerEdit();
      }
    }

    this.contentStore.toggleQuestion(questionId);
  }

  protected collapseAllQuestions(): void {
    this.cancelQuestionEdit();
    this.closeAnswerCreatePanel();
    this.cancelAnswerEdit();
    this.contentStore.collapseAll();
  }

  protected isQuestionEditing(questionId: string): boolean {
    return this.editingQuestionId() === questionId;
  }

  protected startQuestionEdit(question: QuestionAdminFieldsFragment): void {
    if (
      this.contentStore.isLoading() ||
      this.isPageSubmitting() ||
      this.isQuestionSubmitting() ||
      this.isQuestionUpdating() ||
      this.isAnswerSubmitting() ||
      this.isAnswerUpdating() ||
      this.deletingQuestionId() !== null ||
      this.deletingAnswerId() !== null
    ) {
      return;
    }

    if (this.isQuestionEditing(question.id)) {
      this.cancelQuestionEdit();
      return;
    }

    this.closeQuestionCreatePanel();
    this.closeAnswerCreatePanel();
    this.cancelAnswerEdit();
    this.editingQuestionId.set(question.id);
    this.resetQuestionUpdateForm(question);
  }

  protected cancelQuestionEdit(): void {
    this.editingQuestionId.set(null);
    this.resetQuestionUpdateForm();
  }

  protected isQuestionDeleting(questionId: string): boolean {
    return this.deletingQuestionId() === questionId;
  }

  protected isAnswerCreateOpen(questionId: string): boolean {
    return this.answerCreateQuestionId() === questionId;
  }

  protected startAnswerEdit(answer: AnswerAdminFieldsFragment): void {
    if (
      this.contentStore.isLoading() ||
      this.isPageSubmitting() ||
      this.isQuestionSubmitting() ||
      this.isQuestionUpdating() ||
      this.isAnswerSubmitting() ||
      this.isAnswerUpdating() ||
      this.deletingQuestionId() !== null ||
      this.deletingAnswerId() !== null
    ) {
      return;
    }

    if (this.editingAnswerId() === answer.id) {
      this.cancelAnswerEdit();
      return;
    }

    this.closeQuestionCreatePanel();
    this.closeAnswerCreatePanel();
    this.cancelQuestionEdit();
    this.editingAnswerId.set(answer.id);
    this.resetAnswerUpdateForm(answer);
  }

  protected cancelAnswerEdit(): void {
    this.editingAnswerId.set(null);
    this.resetAnswerUpdateForm();
  }

  protected toggleAnswerCreatePanel(questionId: string): void {
    if (
      this.contentStore.isLoading() ||
      this.isPageSubmitting() ||
      this.isQuestionSubmitting() ||
      this.isQuestionUpdating() ||
      this.isAnswerSubmitting() ||
      this.isAnswerUpdating() ||
      this.deletingQuestionId() !== null ||
      this.deletingAnswerId() !== null
    ) {
      return;
    }

    if (this.isAnswerCreateOpen(questionId)) {
      this.closeAnswerCreatePanel();
      return;
    }

    this.closeQuestionCreatePanel();
    this.cancelQuestionEdit();
    this.cancelAnswerEdit();
    this.answerCreateQuestionId.set(questionId);
    this.resetAnswerCreateForm();
  }

  protected closeAnswerCreatePanel(): void {
    this.answerCreateQuestionId.set(null);
    this.resetAnswerCreateForm();
  }

  protected async submitAnswerCreate(questionId: string): Promise<void> {
    if (
      this.contentStore.isLoading() ||
      this.isPageSubmitting() ||
      this.isQuestionSubmitting() ||
      this.isQuestionUpdating() ||
      this.isAnswerSubmitting() ||
      this.deletingQuestionId() !== null ||
      this.deletingAnswerId() !== null ||
      this.answerCreateQuestionId() !== questionId
    ) {
      return;
    }

    this.answerSubmitErrorMessage.set(null);
    this.answerCreateForm.markAllAsTouched();

    if (this.answerCreateForm.invalid) {
      return;
    }

    const text = this.answerTextControl.value.trim();
    const isCorrect = this.answerIsCorrectControl.value;

    if (!text) {
      this.answerTextControl.setErrors({
        ...(this.answerTextControl.errors ?? {}),
        required: true
      });
      this.answerTextControl.markAsTouched();
      return;
    }

    this.isAnswerSubmitting.set(true);

    try {
      await this.contentStore.createAnswer({
        questionId,
        text,
        isCorrect
      });

      this.resetAnswerCreateForm();
      await this.refreshQuestionContent({
        expandQuestionId: questionId
      });
      this.toast.success('Ответ добавлен.');
    } catch (error) {
      if (isNotFoundGraphQlError(error)) {
        this.questMissing.emit();
        return;
      }

      this.answerSubmitErrorMessage.set(
        toGraphQlErrorMessage(
          error,
          'Не получилось добавить ответ. Проверьте данные и попробуйте ещё раз.'
        )
      );
    } finally {
      this.isAnswerSubmitting.set(false);
    }
  }

  protected async submitAnswerUpdate(answerId: string): Promise<void> {
    if (
      this.contentStore.isLoading() ||
      this.isPageSubmitting() ||
      this.isQuestionSubmitting() ||
      this.isQuestionUpdating() ||
      this.isAnswerSubmitting() ||
      this.isAnswerUpdating() ||
      this.editingAnswerId() !== answerId ||
      this.deletingQuestionId() !== null ||
      this.deletingAnswerId() !== null
    ) {
      return;
    }

    this.answerUpdateSubmitErrorMessage.set(null);
    this.answerUpdateForm.markAllAsTouched();

    if (this.answerUpdateForm.invalid) {
      return;
    }

    const text = this.answerUpdateTextControl.value.trim();
    const isCorrect = this.answerUpdateIsCorrectControl.value;

    if (!text) {
      this.answerUpdateTextControl.setErrors({
        ...(this.answerUpdateTextControl.errors ?? {}),
        required: true
      });
      this.answerUpdateTextControl.markAsTouched();
      return;
    }

    this.isAnswerUpdating.set(true);

    try {
      const updatedAnswer = await this.contentStore.updateAnswer({
        id: answerId,
        text,
        isCorrect
      });

      this.cancelAnswerEdit();
      await this.refreshQuestionContent({
        expandQuestionId: updatedAnswer.questionId
      });
      this.toast.success('Ответ сохранён.');
    } catch (error) {
      if (isNotFoundGraphQlError(error)) {
        this.questMissing.emit();
        return;
      }

      this.answerUpdateSubmitErrorMessage.set(
        toGraphQlErrorMessage(
          error,
          'Не получилось сохранить ответ. Проверьте данные и попробуйте ещё раз.'
        )
      );
    } finally {
      this.isAnswerUpdating.set(false);
    }
  }

  protected async confirmQuestionDelete(
    item: QuestContentEditorQuestionViewModel
  ): Promise<void> {
    if (
      this.contentStore.isLoading() ||
      this.isPageSubmitting() ||
      this.isQuestionSubmitting() ||
      this.isQuestionUpdating() ||
      this.isAnswerSubmitting() ||
      this.isAnswerUpdating() ||
      this.deletingQuestionId() !== null ||
      this.deletingAnswerId() !== null
    ) {
      return;
    }

    const dialogRef = this.dialog.open<
      QuestionDeleteDialogComponent,
      QuestionDeleteDialogData,
      boolean | undefined
    >(QuestionDeleteDialogComponent, {
      data: {
        text: item.question.text,
        order: item.question.order,
        answerCount: item.answerCount,
        correctAnswerCount: item.correctAnswerCount
      },
      maxWidth: 'calc(100vw - 2rem)'
    });

    const confirmed = await firstValueFrom(dialogRef.afterClosed());

    if (!confirmed) {
      return;
    }

    this.questionUpdateSubmitErrorMessage.set(null);
    this.questionSubmitErrorMessage.set(null);
    this.deletingQuestionId.set(item.question.id);

    try {
      await this.contentStore.deleteQuestion(item.question.id);

      if (this.editingQuestionId() === item.question.id) {
        this.cancelQuestionEdit();
      }

      if (this.answerCreateQuestionId() === item.question.id) {
        this.closeAnswerCreatePanel();
      }

      if (
        this.editingAnswerId() &&
        item.answers.some((answer) => answer.id === this.editingAnswerId())
      ) {
        this.cancelAnswerEdit();
      }

      await this.refreshQuestionContent();
      this.toast.success(
        item.answerCount > 0
          ? `Вопрос удалён. Также удалено ответов: ${item.answerCount}.`
          : 'Вопрос удалён.'
      );
    } catch (error) {
      if (isNotFoundGraphQlError(error)) {
        this.questMissing.emit();
        return;
      }

      this.toast.error(
        toGraphQlErrorMessage(
          error,
          'Не получилось удалить вопрос. Попробуйте ещё раз.'
        )
      );
    } finally {
      this.deletingQuestionId.set(null);
    }
  }

  protected async confirmAnswerDelete(
    item: QuestContentEditorQuestionViewModel,
    answer: AnswerAdminFieldsFragment
  ): Promise<void> {
    if (
      this.contentStore.isLoading() ||
      this.isPageSubmitting() ||
      this.isQuestionSubmitting() ||
      this.isQuestionUpdating() ||
      this.isAnswerSubmitting() ||
      this.isAnswerUpdating() ||
      this.deletingQuestionId() !== null ||
      this.deletingAnswerId() !== null
    ) {
      return;
    }

    const dialogRef = this.dialog.open<
      AnswerDeleteDialogComponent,
      AnswerDeleteDialogData,
      boolean | undefined
    >(AnswerDeleteDialogComponent, {
      data: {
        text: answer.text,
        isCorrect: answer.isCorrect,
        questionOrder: item.question.order,
        questionText: item.question.text
      },
      maxWidth: 'calc(100vw - 2rem)'
    });

    const confirmed = await firstValueFrom(dialogRef.afterClosed());

    if (!confirmed) {
      return;
    }

    this.answerSubmitErrorMessage.set(null);
    this.answerUpdateSubmitErrorMessage.set(null);
    this.deletingAnswerId.set(answer.id);

    try {
      const deletedAnswer = await this.contentStore.deleteAnswer(answer.id);

      if (this.editingAnswerId() === answer.id) {
        this.cancelAnswerEdit();
      }

      await this.refreshQuestionContent({
        expandQuestionId: deletedAnswer.questionId
      });
      this.toast.success(
        answer.isCorrect
          ? 'Ответ удалён. Количество правильных ответов обновлено.'
          : 'Ответ удалён.'
      );
    } catch (error) {
      if (isNotFoundGraphQlError(error)) {
        this.questMissing.emit();
        return;
      }

      this.toast.error(
        toGraphQlErrorMessage(
          error,
          'Не получилось удалить ответ. Попробуйте ещё раз.'
        )
      );
    } finally {
      this.deletingAnswerId.set(null);
    }
  }

  protected async submitQuestionUpdate(questionId: string): Promise<void> {
    if (
      this.contentStore.isLoading() ||
      this.isPageSubmitting() ||
      this.isQuestionSubmitting() ||
      this.isQuestionUpdating() ||
      this.editingQuestionId() !== questionId ||
      this.deletingQuestionId() !== null ||
      this.deletingAnswerId() !== null
    ) {
      return;
    }

    this.questionUpdateSubmitErrorMessage.set(null);
    this.questionUpdateForm.markAllAsTouched();

    if (this.questionUpdateForm.invalid) {
      return;
    }

    const text = this.questionUpdateTextControl.value.trim();
    const order = this.questionUpdateOrderControl.value;

    if (!text) {
      this.questionUpdateTextControl.setErrors({
        ...(this.questionUpdateTextControl.errors ?? {}),
        required: true
      });
      this.questionUpdateTextControl.markAsTouched();
      return;
    }

    if (!Number.isInteger(order) || order < 1) {
      this.questionUpdateOrderControl.setErrors({
        ...(this.questionUpdateOrderControl.errors ?? {}),
        min: { min: 1, actual: order }
      });
      this.questionUpdateOrderControl.markAsTouched();
      return;
    }

    this.isQuestionUpdating.set(true);

    try {
      const updatedQuestion = await this.contentStore.updateQuestion({
        id: questionId,
        text,
        order
      });

      this.cancelQuestionEdit();
      await this.refreshQuestionContent({
        expandQuestionId: updatedQuestion.id
      });
      this.toast.success('Вопрос сохранён.');
    } catch (error) {
      if (isNotFoundGraphQlError(error)) {
        this.questMissing.emit();
        return;
      }

      this.questionUpdateSubmitErrorMessage.set(
        toGraphQlErrorMessage(
          error,
          'Не получилось сохранить вопрос. Проверьте данные и попробуйте ещё раз.'
        )
      );
    } finally {
      this.isQuestionUpdating.set(false);
    }
  }

  protected async submitQuestionCreate(): Promise<void> {
    if (
      this.contentStore.isLoading() ||
      this.isPageSubmitting() ||
      this.isQuestionSubmitting() ||
      this.deletingQuestionId() !== null ||
      this.deletingAnswerId() !== null ||
      !this.isQuestionCreatePanelOpen()
    ) {
      return;
    }

    this.questionSubmitErrorMessage.set(null);
    this.questionCreateForm.markAllAsTouched();

    if (this.questionCreateForm.invalid) {
      return;
    }

    const text = this.questionTextControl.value.trim();
    const order = this.questionOrderControl.value;
    const quest = this.quest();

    if (!text) {
      this.questionTextControl.setErrors({
        ...(this.questionTextControl.errors ?? {}),
        required: true
      });
      this.questionTextControl.markAsTouched();
      return;
    }

    if (!Number.isInteger(order) || order < 1) {
      this.questionOrderControl.setErrors({
        ...(this.questionOrderControl.errors ?? {}),
        min: { min: 1, actual: order }
      });
      this.questionOrderControl.markAsTouched();
      return;
    }

    this.isQuestionSubmitting.set(true);

    try {
      const createdQuestion = await this.contentStore.createQuestion({
        questId: quest.id,
        text,
        order
      });

      this.resetQuestionCreateForm(this.nextQuestionOrder());
      await this.refreshQuestionContent({
        expandQuestionId: createdQuestion.id
      });
      this.toast.success('Вопрос добавлен.');
    } catch (error) {
      if (isNotFoundGraphQlError(error)) {
        this.questMissing.emit();
        return;
      }

      this.questionSubmitErrorMessage.set(
        toGraphQlErrorMessage(
          error,
          'Не получилось добавить вопрос. Проверьте данные и попробуйте ещё раз.'
        )
      );
    } finally {
      this.isQuestionSubmitting.set(false);
    }
  }

  protected toggleQuestionCreatePanel(): void {
    if (
      this.contentStore.isLoading() ||
      this.isPageSubmitting() ||
      this.isQuestionSubmitting() ||
      this.isQuestionUpdating() ||
      this.isAnswerSubmitting() ||
      this.isAnswerUpdating() ||
      this.deletingQuestionId() !== null ||
      this.deletingAnswerId() !== null
    ) {
      return;
    }

    if (this.isQuestionCreatePanelOpen()) {
      this.closeQuestionCreatePanel();
      return;
    }

    this.openQuestionCreatePanel();
  }

  protected openQuestionCreatePanel(): void {
    if (
      this.contentStore.isLoading() ||
      this.isPageSubmitting() ||
      this.isQuestionSubmitting() ||
      this.isQuestionUpdating() ||
      this.isAnswerSubmitting() ||
      this.isAnswerUpdating() ||
      this.deletingQuestionId() !== null ||
      this.deletingAnswerId() !== null
    ) {
      return;
    }

    this.cancelQuestionEdit();
    this.closeAnswerCreatePanel();
    this.cancelAnswerEdit();
    this.resetQuestionCreateForm(this.nextQuestionOrder());
    this.isQuestionCreatePanelOpen.set(true);

    afterNextRender(
      () => {
        this.questionCreatePanel?.scrollIntoView();
        this.questionCreatePanel?.focusTextInput();
      },
      { injector: this.injector }
    );
  }

  protected closeQuestionCreatePanel(): void {
    this.resetQuestionCreateForm(1);
    this.isQuestionCreatePanelOpen.set(false);
  }

  protected getQuestionTextErrorMessage(): string | null {
    return this.getControlErrorMessage(this.questionTextControl, {
      required: 'Укажи текст вопроса.'
    });
  }

  protected getQuestionOrderErrorMessage(): string | null {
    return this.getControlErrorMessage(this.questionOrderControl, {
      required: 'Укажи порядок вопроса.',
      min: 'Порядок должен быть не меньше 1.'
    });
  }

  protected getQuestionUpdateTextErrorMessage(): string | null {
    return this.getControlErrorMessage(this.questionUpdateTextControl, {
      required: 'Укажи текст вопроса.'
    });
  }

  protected getQuestionUpdateOrderErrorMessage(): string | null {
    return this.getControlErrorMessage(this.questionUpdateOrderControl, {
      required: 'Укажи порядок вопроса.',
      min: 'Порядок должен быть не меньше 1.'
    });
  }

  protected getAnswerTextErrorMessage(): string | null {
    return this.getControlErrorMessage(this.answerTextControl, {
      required: 'Укажи текст ответа.'
    });
  }

  protected getAnswerUpdateTextErrorMessage(): string | null {
    return this.getControlErrorMessage(this.answerUpdateTextControl, {
      required: 'Укажи текст ответа.'
    });
  }

  private async refreshQuestionContent(options?: {
    expandQuestionId?: string;
  }): Promise<void> {
    try {
      await this.contentStore.refresh({
        expandQuestionId: options?.expandQuestionId
      });
    } catch (error) {
      this.toast.info(
        toGraphQlErrorMessage(
          error,
          'Изменения сохранены, но список вопросов пока не обновился. Обновите страницу ещё раз.'
        )
      );
    }
  }

  private resetQuestionCreateForm(order: number): void {
    this.questionCreateForm.reset(
      {
        text: '',
        order
      },
      { emitEvent: false }
    );
    this.questionCreateForm.markAsPristine();
    this.questionCreateForm.markAsUntouched();
    this.questionSubmitErrorMessage.set(null);
  }

  private resetQuestionUpdateForm(
    question?: Pick<QuestionAdminFieldsFragment, 'text' | 'order'>
  ): void {
    this.questionUpdateForm.reset(
      {
        text: question?.text ?? '',
        order: question?.order ?? 1
      },
      { emitEvent: false }
    );
    this.questionUpdateForm.markAsPristine();
    this.questionUpdateForm.markAsUntouched();
    this.questionUpdateSubmitErrorMessage.set(null);
  }

  private resetAnswerCreateForm(): void {
    this.answerCreateForm.reset(
      {
        text: '',
        isCorrect: false
      },
      { emitEvent: false }
    );
    this.answerCreateForm.markAsPristine();
    this.answerCreateForm.markAsUntouched();
    this.answerCreatePanel?.resetSubmissionState();
    this.answerSubmitErrorMessage.set(null);
  }

  private resetAnswerUpdateForm(
    answer?: Pick<AnswerAdminFieldsFragment, 'text' | 'isCorrect'>
  ): void {
    this.answerUpdateForm.reset(
      {
        text: answer?.text ?? '',
        isCorrect: answer?.isCorrect ?? false
      },
      { emitEvent: false }
    );
    this.answerUpdateForm.markAsPristine();
    this.answerUpdateForm.markAsUntouched();
    this.answerUpdateSubmitErrorMessage.set(null);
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
