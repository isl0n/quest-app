import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewChild,
  input,
  output
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormGroupDirective,
  ReactiveFormsModule
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { ErrorStateMatcher } from '@angular/material/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { QaCardComponent } from '@quest-app/web-ui';

class TouchedOnlyErrorStateMatcher implements ErrorStateMatcher {
  isErrorState(control: FormControl | null): boolean {
    return Boolean(control?.invalid && control.touched);
  }
}

@Component({
  selector: 'qa-create-answer-panel',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    QaCardComponent
  ],
  templateUrl: './create-answer-panel.html',
  styleUrl: './create-answer-panel.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CreateAnswerPanelComponent {
  protected readonly answerTextErrorStateMatcher =
    new TouchedOnlyErrorStateMatcher();

  readonly questionOrder = input.required<number>();
  readonly questionText = input.required<string>();
  readonly form = input.required<FormGroup>();
  readonly answerTextControl = input.required<FormControl<string>>();
  readonly isCorrectControl = input.required<FormControl<boolean>>();
  readonly answerTextErrorMessage = input<string | null>(null);
  readonly submitErrorMessage = input<string | null>(null);
  readonly isAnswerSubmitting = input.required<boolean>();
  readonly isPageSubmitting = input.required<boolean>();
  readonly isQuestionUpdating = input.required<boolean>();
  readonly hasPendingDelete = input.required<boolean>();

  readonly cancelRequested = output<void>();
  readonly submitForm = output<void>();

  @ViewChild('panelElement')
  private panelElement?: ElementRef<HTMLElement>;

  @ViewChild('answerTextInput')
  private answerTextInput?: ElementRef<HTMLTextAreaElement>;

  @ViewChild(FormGroupDirective)
  private formGroupDirective?: FormGroupDirective;

  scrollIntoView(): void {
    this.panelElement?.nativeElement.scrollIntoView?.({
      behavior: 'smooth',
      block: 'nearest'
    });
  }

  focusTextInput(): void {
    this.answerTextInput?.nativeElement.focus?.({
      preventScroll: true
    });
  }

  resetSubmissionState(): void {
    this.formGroupDirective?.resetForm(this.form().getRawValue());
  }

  protected handleCancel(): void {
    this.cancelRequested.emit();
  }

  protected handleSubmit(): void {
    this.submitForm.emit();
  }
}
