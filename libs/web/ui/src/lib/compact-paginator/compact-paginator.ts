import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  input,
  output,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'qa-compact-paginator',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './compact-paginator.html',
  styleUrl: './compact-paginator.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QaCompactPaginatorComponent {
  readonly pageNumber = input(1);
  readonly pageSize = input(10);
  readonly pageSizeOptions = input<readonly number[]>([10, 20, 50]);

  readonly canGoPrevious = input(false, { transform: booleanAttribute });
  readonly canGoNext = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  readonly pageLabel = input('Страница');
  readonly pageSizeLabel = input('На странице');
  readonly previousLabel = input('Предыдущая страница');
  readonly nextLabel = input('Следующая страница');

  readonly previous = output<void>();
  readonly next = output<void>();
  readonly pageSizeChange = output<number>();

  protected onPreviousClick(): void {
    if (this.disabled() || !this.canGoPrevious()) {
      return;
    }

    this.previous.emit();
  }

  protected onNextClick(): void {
    if (this.disabled() || !this.canGoNext()) {
      return;
    }

    this.next.emit();
  }

  protected onPageSizeSelectChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    const parsed = Number.parseInt(target?.value ?? '', 10);

    if (!Number.isFinite(parsed)) {
      return;
    }

    this.pageSizeChange.emit(parsed);
  }
}
