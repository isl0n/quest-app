import {
  ChangeDetectionStrategy,
  Component,
  ViewChild,
  input,
  output
} from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';

import type { AnswerAdminFieldsFragment } from '@quest-app/web-data-access-gql';

import { QuestionDetailsBlockComponent } from '../question-details-block/question-details-block';
import { QuestionRowHeaderComponent } from '../question-row-header/question-row-header';

@Component({
  selector: 'qa-question-row',
  standalone: true,
  imports: [QuestionDetailsBlockComponent, QuestionRowHeaderComponent],
  templateUrl: './question-row.html',
  styleUrl: './question-row.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuestionRowComponent {
  readonly questionId = input.required<string>();
  readonly questionOrder = input.required<number>();
  readonly questionText = input.required<string>();
  readonly answerCount = input.required<number>();
  readonly correctAnswerCount = input.required<number>();
  readonly answers = input.required<readonly AnswerAdminFieldsFragment[]>();
  readonly isExpanded = input.required<boolean>();
  readonly isEditing = input.required<boolean>();
  readonly isAnswerCreateOpen = input.required<boolean>();
  readonly editingAnswerId = input<string | null>(null);
  readonly deletingAnswerId = input<string | null>(null);
  readonly form = input.required<FormGroup>();
  readonly questionTextControl = input.required<FormControl<string>>();
  readonly questionOrderControl = input.required<FormControl<number>>();
  readonly answerCreateForm = input.required<FormGroup>();
  readonly answerTextControl = input.required<FormControl<string>>();
  readonly isCorrectControl = input.required<FormControl<boolean>>();
  readonly answerUpdateForm = input.required<FormGroup>();
  readonly answerUpdateTextControl = input.required<FormControl<string>>();
  readonly answerUpdateIsCorrectControl = input.required<FormControl<boolean>>();
  readonly questionTextErrorMessage = input<string | null>(null);
  readonly questionOrderErrorMessage = input<string | null>(null);
  readonly answerTextErrorMessage = input<string | null>(null);
  readonly answerUpdateTextErrorMessage = input<string | null>(null);
  readonly submitErrorMessage = input<string | null>(null);
  readonly answerSubmitErrorMessage = input<string | null>(null);
  readonly answerUpdateSubmitErrorMessage = input<string | null>(null);
  readonly isQuestionSubmitting = input.required<boolean>();
  readonly isQuestionUpdating = input.required<boolean>();
  readonly isAnswerSubmitting = input.required<boolean>();
  readonly isAnswerUpdating = input.required<boolean>();
  readonly isPageSubmitting = input.required<boolean>();
  readonly hasPendingDelete = input.required<boolean>();
  readonly isDeleting = input.required<boolean>();

  readonly toggleRequested = output<void>();
  readonly startEdit = output<void>();
  readonly startAnswerEdit = output<AnswerAdminFieldsFragment>();
  readonly toggleAnswerCreate = output<void>();
  readonly cancelAnswerCreate = output<void>();
  readonly submitAnswerCreate = output<void>();
  readonly cancelAnswerEdit = output<void>();
  readonly submitAnswerUpdate = output<string>();
  readonly confirmAnswerDelete = output<AnswerAdminFieldsFragment>();
  readonly confirmDelete = output<void>();
  readonly cancelEdit = output<void>();
  readonly submitEdit = output<void>();

  @ViewChild(QuestionDetailsBlockComponent)
  private detailsBlock?: QuestionDetailsBlockComponent;

  scrollAnswerCreateIntoView(): void {
    this.detailsBlock?.scrollAnswerCreateIntoView();
  }

  focusAnswerCreateTextInput(): void {
    this.detailsBlock?.focusAnswerCreateTextInput();
  }

  protected handleToggle(): void {
    this.toggleRequested.emit();
  }

  protected handleStartEdit(): void {
    this.startEdit.emit();
  }

  protected handleToggleAnswerCreate(): void {
    this.toggleAnswerCreate.emit();
  }

  protected handleStartAnswerEdit(answer: AnswerAdminFieldsFragment): void {
    this.startAnswerEdit.emit(answer);
  }

  protected handleCancelAnswerCreate(): void {
    this.cancelAnswerCreate.emit();
  }

  protected handleSubmitAnswerCreate(): void {
    this.submitAnswerCreate.emit();
  }

  protected handleCancelAnswerEdit(): void {
    this.cancelAnswerEdit.emit();
  }

  protected handleSubmitAnswerUpdate(answerId: string): void {
    this.submitAnswerUpdate.emit(answerId);
  }

  protected handleConfirmAnswerDelete(answer: AnswerAdminFieldsFragment): void {
    this.confirmAnswerDelete.emit(answer);
  }

  protected handleConfirmDelete(): void {
    this.confirmDelete.emit();
  }

  protected handleCancelEdit(): void {
    this.cancelEdit.emit();
  }

  protected handleSubmitEdit(): void {
    this.submitEdit.emit();
  }
}
