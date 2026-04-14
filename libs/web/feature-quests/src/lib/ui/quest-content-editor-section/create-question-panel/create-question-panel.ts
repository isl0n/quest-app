import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewChild,
  input,
  output
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { QaCardComponent } from '@quest-app/web-ui';

@Component({
  selector: 'qa-create-question-panel',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    QaCardComponent
  ],
  templateUrl: './create-question-panel.html',
  styleUrl: './create-question-panel.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CreateQuestionPanelComponent {
  readonly questTitle = input.required<string>();
  readonly nextQuestionOrder = input.required<number>();
  readonly form = input.required<FormGroup>();
  readonly questionTextControl = input.required<FormControl<string>>();
  readonly questionOrderControl = input.required<FormControl<number>>();
  readonly questionTextErrorMessage = input<string | null>(null);
  readonly questionOrderErrorMessage = input<string | null>(null);
  readonly submitErrorMessage = input<string | null>(null);
  readonly isQuestionSubmitting = input.required<boolean>();
  readonly isPageSubmitting = input.required<boolean>();

  readonly cancelRequested = output<void>();
  readonly submitForm = output<void>();

  @ViewChild('panelElement')
  private panelElement?: ElementRef<HTMLElement>;

  @ViewChild('questionTextInput')
  private questionTextInput?: ElementRef<HTMLTextAreaElement>;

  scrollIntoView(): void {
    this.panelElement?.nativeElement.scrollIntoView?.({
      behavior: 'smooth',
      block: 'start'
    });
  }

  focusTextInput(): void {
    this.questionTextInput?.nativeElement.focus?.({
      preventScroll: true
    });
  }

  protected handleCancel(): void {
    this.cancelRequested.emit();
  }

  protected handleSubmit(): void {
    this.submitForm.emit();
  }
}
