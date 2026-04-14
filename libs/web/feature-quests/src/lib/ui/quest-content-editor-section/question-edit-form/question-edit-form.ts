import {
  ChangeDetectionStrategy,
  Component,
  input,
  output
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'qa-question-edit-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './question-edit-form.html',
  styleUrl: './question-edit-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuestionEditFormComponent {
  readonly questionId = input.required<string>();
  readonly currentQuestionOrder = input.required<number>();
  readonly form = input.required<FormGroup>();
  readonly questionTextControl = input.required<FormControl<string>>();
  readonly questionOrderControl = input.required<FormControl<number>>();
  readonly questionTextErrorMessage = input<string | null>(null);
  readonly questionOrderErrorMessage = input<string | null>(null);
  readonly submitErrorMessage = input<string | null>(null);
  readonly isQuestionUpdating = input.required<boolean>();
  readonly isQuestionSubmitting = input.required<boolean>();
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
