import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  input,
  output
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { QaCardComponent } from '../card/card';

@Component({
  selector: 'qa-result-card',
  standalone: true,
  imports: [DatePipe, RouterLink, MatButtonModule, MatIconModule, QaCardComponent],
  templateUrl: './result-card.html',
  styleUrl: './result-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QaResultCardComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
  readonly completedAt = input.required<string>();
  readonly score = input.required<number>();

  readonly link = input<readonly (string | number)[] | string | null>(null);
  readonly linkAriaLabel = input('Открыть');
  readonly linkTitle = input('Открыть');

  readonly archiveVisible = input(false);
  readonly archiveDisabled = input(false);
  readonly archiveAriaLabel = input('Архивировать результат');
  readonly archiveTitle = input('Архивировать результат');
  readonly archiveRequested = output<void>();

  protected requestArchive(): void {
    if (this.archiveDisabled()) {
      return;
    }

    this.archiveRequested.emit();
  }
}
