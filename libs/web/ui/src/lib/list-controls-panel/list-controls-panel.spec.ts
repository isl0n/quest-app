import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { QaListControlsPanelComponent } from './list-controls-panel';

@Component({
  standalone: true,
  imports: [QaListControlsPanelComponent],
  template: `
    <qa-list-controls-panel
      [title]="title()"
      [description]="description()"
      [expanded]="expanded()"
      [applyDisabled]="applyDisabled()"
      [refreshDisabled]="refreshDisabled()"
      [resetDisabled]="resetDisabled()"
      [toggleDisabled]="toggleDisabled()"
      [highlightActiveControls]="highlightActiveControls()"
      [applyLabel]="applyLabel()"
      [refreshLabel]="refreshLabel()"
      [resetLabel]="resetLabel()"
      [expandLabel]="expandLabel()"
      [collapseLabel]="collapseLabel()"
      [highlightActiveControlsLabel]="highlightActiveControlsLabel()"
      (applyClicked)="onApply()"
      (refreshClicked)="onRefresh()"
      (resetClicked)="onReset()"
      (expandedChange)="onExpandedChange($event)"
    >
      <div qaListControlsSummary>Сводка фильтров</div>
      <div qaListControlsBody>Контент панели</div>
    </qa-list-controls-panel>
  `
})
class TestHostComponent {
  readonly title = signal('Фильтры и сортировка');
  readonly description = signal<string | null>(null);
  readonly expanded = signal(false);
  readonly applyDisabled = signal(false);
  readonly refreshDisabled = signal(false);
  readonly resetDisabled = signal(false);
  readonly toggleDisabled = signal(false);
  readonly highlightActiveControls = signal(false);
  readonly applyLabel = signal('Применить');
  readonly refreshLabel = signal('Обновить');
  readonly resetLabel = signal('Сбросить');
  readonly expandLabel = signal('Развернуть панель');
  readonly collapseLabel = signal('Применить и свернуть');
  readonly highlightActiveControlsLabel = signal(
    'Применены нестандартные параметры фильтрации или сортировки'
  );

  readonly onApply = vi.fn();
  readonly onRefresh = vi.fn();
  readonly onReset = vi.fn();
  readonly onExpandedChange = vi.fn((expanded: boolean) => {
    this.expanded.set(expanded);
  });
}

describe('QaListControlsPanelComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders collapsed controls and emits refresh/reset/toggle actions', () => {
    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button')
    ) as HTMLButtonElement[];
    const refreshButton = buttons.find(
      (button) => button.getAttribute('aria-label') === 'Обновить'
    );
    const resetButton = buttons.find(
      (button) => button.getAttribute('aria-label') === 'Сбросить'
    );
    const toggleButton = buttons.find(
      (button) => button.getAttribute('aria-label') === 'Развернуть панель'
    );

    expect(fixture.nativeElement.textContent).toContain('Сводка фильтров');
    expect(fixture.nativeElement.textContent).not.toContain('Контент панели');

    refreshButton?.click();
    resetButton?.click();
    toggleButton?.click();
    fixture.detectChanges();

    expect(host.onRefresh).toHaveBeenCalledTimes(1);
    expect(host.onReset).toHaveBeenCalledTimes(1);
    expect(host.onExpandedChange).toHaveBeenCalledWith(true);
    expect(fixture.nativeElement.textContent).toContain('Контент панели');
  });

  it('renders expanded actions and emits apply plus collapse events', () => {
    host.expanded.set(true);
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button')
    ) as HTMLButtonElement[];
    const applyButton = buttons.find((button) =>
      button.textContent?.includes('Применить')
    );
    const collapseButton = buttons.find((button) =>
      button.textContent?.includes('Применить и свернуть')
    );

    expect(fixture.nativeElement.textContent).toContain('Контент панели');
    expect(fixture.nativeElement.textContent).not.toContain('Сводка фильтров');

    applyButton?.click();
    collapseButton?.click();

    expect(host.onApply).toHaveBeenCalledTimes(1);
    expect(host.onExpandedChange).toHaveBeenCalledWith(false);
  });

  it('does not emit expandedChange when toggle is disabled', () => {
    host.toggleDisabled.set(true);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(
      root.querySelectorAll<HTMLButtonElement>('button')
    );
    const toggleButton = buttons.find(
      (button) => button.getAttribute('aria-label') === 'Развернуть панель'
    );

    expect(toggleButton?.disabled).toBe(true);

    toggleButton?.click();

    expect(host.onExpandedChange).not.toHaveBeenCalled();
  });

  it('renders expanded heading, custom labels, indicator and disabled action states', () => {
    host.expanded.set(true);
    host.description.set('Точная настройка отображения списка');
    host.applyDisabled.set(true);
    host.refreshDisabled.set(true);
    host.resetDisabled.set(true);
    host.highlightActiveControls.set(true);
    host.applyLabel.set('Сохранить');
    host.refreshLabel.set('Повторить загрузку');
    host.resetLabel.set('Вернуть значения');
    host.collapseLabel.set('Свернуть панель');
    host.highlightActiveControlsLabel.set('Есть активные фильтры');
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button'));
    const applyButton = buttons.find((button) =>
      button.textContent?.includes('Сохранить')
    );
    const refreshButton = buttons.find((button) =>
      button.textContent?.includes('Повторить загрузку')
    );
    const resetButton = buttons.find((button) =>
      button.textContent?.includes('Вернуть значения')
    );
    const collapseButton = buttons.find((button) =>
      button.textContent?.includes('Свернуть панель')
    );
    const indicator = root.querySelector(
      '.qa-list-controls-panel__state-indicator'
    ) as HTMLElement | null;

    expect(root.querySelector('.qa-list-controls-panel__title')?.textContent).toContain(
      'Фильтры и сортировка'
    );
    expect(
      root.querySelector('.qa-list-controls-panel__description')?.textContent
    ).toContain('Точная настройка отображения списка');
    expect(indicator?.getAttribute('aria-label')).toBe('Есть активные фильтры');
    expect(applyButton?.disabled).toBe(true);
    expect(refreshButton?.disabled).toBe(true);
    expect(resetButton?.disabled).toBe(true);
    expect(collapseButton?.disabled).toBe(false);
  });

  it('renders custom collapsed labels and keeps summary visible with active indicator', () => {
    host.highlightActiveControls.set(true);
    host.refreshLabel.set('Перезагрузить список');
    host.resetLabel.set('Очистить фильтры');
    host.expandLabel.set('Открыть панель');
    host.highlightActiveControlsLabel.set('Выбран нестандартный режим');
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button'));
    const refreshButton = buttons.find(
      (button) => button.getAttribute('aria-label') === 'Перезагрузить список'
    );
    const resetButton = buttons.find(
      (button) => button.getAttribute('aria-label') === 'Очистить фильтры'
    );
    const toggleButton = buttons.find(
      (button) => button.getAttribute('aria-label') === 'Открыть панель'
    );
    const indicator = root.querySelector(
      '.qa-list-controls-panel__state-indicator'
    ) as HTMLElement | null;

    expect(root.textContent).toContain('Сводка фильтров');
    expect(root.querySelector('.qa-list-controls-panel__description')).toBeNull();
    expect(refreshButton).toBeTruthy();
    expect(resetButton).toBeTruthy();
    expect(toggleButton).toBeTruthy();
    expect(indicator?.getAttribute('aria-label')).toBe(
      'Выбран нестандартный режим'
    );
  });

  it('keeps the host title attribute cleared and hides empty expanded descriptions', () => {
    host.expanded.set(true);
    host.description.set('');
    fixture.detectChanges();

    const root = fixture.nativeElement.querySelector(
      'qa-list-controls-panel'
    ) as HTMLElement | null;
    const description = fixture.nativeElement.querySelector(
      '.qa-list-controls-panel__description'
    );

    expect(root?.getAttribute('title')).toBeNull();
    expect(description).toBeNull();
    expect(
      fixture.nativeElement.querySelector('.qa-list-controls-panel__title')
        ?.textContent
    ).toContain('Фильтры и сортировка');
  });

  it('disables the expanded collapse action when toggle is disabled and keeps the panel open', () => {
    host.expanded.set(true);
    host.toggleDisabled.set(true);
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button')
    ) as HTMLButtonElement[];
    const collapseButton = buttons.find((button) =>
      button.textContent?.includes('Применить и свернуть')
    );

    expect(collapseButton?.disabled).toBe(true);

    collapseButton?.click();
    fixture.detectChanges();

    expect(host.onExpandedChange).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Контент панели');
  });

  it('applies booleanAttribute inputs passed as strings on the standalone component', async () => {
    TestBed.resetTestingModule();

    await TestBed.configureTestingModule({
      imports: [QaListControlsPanelComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(QaListControlsPanelComponent);

    fixture.componentRef.setInput('expanded', '');
    fixture.componentRef.setInput('applyDisabled', '');
    fixture.componentRef.setInput('refreshDisabled', '');
    fixture.componentRef.setInput('resetDisabled', '');
    fixture.componentRef.setInput('toggleDisabled', '');
    fixture.componentRef.setInput('highlightActiveControls', '');
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button'));
    const applyButton = buttons.find((button) =>
      button.textContent?.includes('Применить')
    );
    const refreshButton = buttons.find((button) =>
      button.textContent?.includes('Обновить')
    );
    const resetButton = buttons.find((button) =>
      button.textContent?.includes('Сбросить')
    );
    const collapseButton = buttons.find((button) =>
      button.textContent?.includes('Применить и свернуть')
    );

    expect(root.textContent).toContain('Фильтры и сортировка');
    expect(root.textContent).not.toContain('Сводка фильтров');
    expect(
      root.querySelector('.qa-list-controls-panel__state-indicator')
    ).toBeTruthy();
    expect(applyButton?.disabled).toBe(true);
    expect(refreshButton?.disabled).toBe(true);
    expect(resetButton?.disabled).toBe(true);
    expect(collapseButton?.disabled).toBe(true);
  });
});
