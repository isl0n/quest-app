import { Component, input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { QaCardComponent } from '../../card/card';

@Component({
  selector: 'qa-loading-block',
  standalone: true,
  imports: [QaCardComponent, MatProgressSpinnerModule],
  templateUrl: './loading-block.html',
  styleUrl: './loading-block.css'
})
export class QaLoadingBlockComponent {
  readonly label = input<string>('Загрузка…');
}
