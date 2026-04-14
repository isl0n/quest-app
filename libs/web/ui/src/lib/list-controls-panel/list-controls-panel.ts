import { ChangeDetectionStrategy, Component, booleanAttribute, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

import { QaCardComponent } from '../card/card';

@Component({
  selector: 'qa-list-controls-panel',
  standalone: true,
  imports: [QaCardComponent, MatButtonModule, MatIconModule, MatTooltipModule],
  templateUrl: './list-controls-panel.html',
  styleUrl: './list-controls-panel.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.title]': 'null',
  },
})
export class QaListControlsPanelComponent {
  readonly title = input('Фильтры и сортировка');
  readonly description = input<string | null>(null);

  readonly expanded = input(false, { transform: booleanAttribute });

  readonly applyDisabled = input(false, { transform: booleanAttribute });
  readonly highlightActiveControls = input(false, { transform: booleanAttribute });
  readonly refreshDisabled = input(false, { transform: booleanAttribute });
  readonly resetDisabled = input(false, { transform: booleanAttribute });
  readonly toggleDisabled = input(false, { transform: booleanAttribute });

  readonly applyLabel = input('Применить');
  readonly refreshLabel = input('Обновить');
  readonly resetLabel = input('Сбросить');
  readonly expandLabel = input('Развернуть панель');
  readonly collapseLabel = input('Применить и свернуть');
  readonly highlightActiveControlsLabel = input(
    'Применены нестандартные параметры фильтрации или сортировки'
  );

  readonly applyClicked = output<void>();
  readonly refreshClicked = output<void>();
  readonly resetClicked = output<void>();
  readonly expandedChange = output<boolean>();

  protected toggleExpanded(): void {
    if (this.toggleDisabled()) {
      return;
    }

    this.expandedChange.emit(!this.expanded());
  }
}
