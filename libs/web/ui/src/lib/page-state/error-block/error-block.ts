import { Component, EventEmitter, Output, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

import { QaCardComponent } from '../../card/card';

@Component({
  selector: 'qa-error-block',
  standalone: true,
  imports: [QaCardComponent, MatButtonModule],
  templateUrl: './error-block.html',
  styleUrl: './error-block.css',
})
export class QaErrorBlockComponent {
  readonly title = input<string>('Что-то пошло не так');
  readonly message = input<string | null>(null);

  @Output() retry = new EventEmitter<void>();
}
