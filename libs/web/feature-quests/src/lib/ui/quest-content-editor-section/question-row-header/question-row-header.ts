import {
  ChangeDetectionStrategy,
  Component,
  input,
  output
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'qa-question-row-header',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './question-row-header.html',
  styleUrl: './question-row-header.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuestionRowHeaderComponent {
  readonly questionOrder = input.required<number>();
  readonly questionText = input.required<string>();
  readonly answerCount = input.required<number>();
  readonly correctAnswerCount = input.required<number>();
  readonly isExpanded = input.required<boolean>();

  readonly toggleRequested = output<void>();

  protected handleToggle(): void {
    this.toggleRequested.emit();
  }
}
