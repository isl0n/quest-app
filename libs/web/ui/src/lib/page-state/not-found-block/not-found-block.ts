import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';

import { QaEmptyStateComponent } from '../empty-state/empty-state';

@Component({
  selector: 'qa-not-found-block',
  standalone: true,
  imports: [QaEmptyStateComponent, RouterLink, MatButtonModule],
  templateUrl: './not-found-block.html'
})
export class QaNotFoundBlockComponent {
  readonly title = input<string>('404 — Страница не найдена');
  readonly message = input<string>('Страница, которую вы запросили, не существует.');
  readonly homeLink = input<string>('/');
  readonly actionLabel = input<string>('На главную');
}
