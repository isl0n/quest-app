import { Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { QaCardComponent } from '../../card/card';

@Component({
  selector: 'qa-empty-state',
  standalone: true,
  imports: [QaCardComponent, MatIconModule, MatButtonModule],
  templateUrl: './empty-state.html',
  styleUrl: './empty-state.css'
})
export class QaEmptyStateComponent {
  readonly title = input.required<string>();
  readonly message = input<string | null>(null);
  readonly icon = input<string | null>(null);
}
