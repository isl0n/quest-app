import {
  ChangeDetectionStrategy,
  Component,
  input,
  output
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { ErrorStateMatcher } from '@angular/material/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

class TouchedOnlyErrorStateMatcher implements ErrorStateMatcher {
  isErrorState(control: FormControl | null): boolean {
    return Boolean(control?.invalid && control.touched);
  }
}

@Component({
  selector: 'qa-answer-edit-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './answer-edit-form.html',
  styleUrl: './answer-edit-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AnswerEditFormComponent {
  protected readonly answerTextErrorStateMatcher =
    new TouchedOnlyErrorStateMatcher();

  readonly answerId = input.required<string>();
  readonly form = input.required<FormGroup>();
  readonly answerTextControl = input.required<FormControl<string>>();
  readonly isCorrectControl = input.required<FormControl<boolean>>();
  readonly answerTextErrorMessage = input<string | null>(null);
  readonly submitErrorMessage = input<string | null>(null);
  readonly isAnswerUpdating = input.required<boolean>();
  readonly isQuestionSubmitting = input.required<boolean>();
  readonly isQuestionUpdating = input.required<boolean>();
  readonly isAnswerSubmitting = input.required<boolean>();
  readonly isPageSubmitting = input.required<boolean>();
  readonly hasPendingDelete = input.required<boolean>();

  readonly cancelEdit = output<void>();
  readonly submitEdit = output<void>();

  protected handleCancel(): void {
    this.cancelEdit.emit();
  }

  protected handleSubmit(): void {
    this.submitEdit.emit();
  }
}
