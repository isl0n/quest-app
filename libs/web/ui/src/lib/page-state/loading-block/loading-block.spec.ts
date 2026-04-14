import { TestBed } from '@angular/core/testing';

import { QaLoadingBlockComponent } from './loading-block';

describe('QaLoadingBlockComponent', () => {
  it('renders the configured label and spinner aria text', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [QaLoadingBlockComponent]
    }).createComponent(QaLoadingBlockComponent);

    fixture.componentRef.setInput('label', 'Подгружаем результаты');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    const spinner = fixture.nativeElement.querySelector(
      'mat-progress-spinner'
    ) as HTMLElement;

    expect(text).toContain('Подгружаем результаты');
    expect(spinner.getAttribute('aria-label')).toBe('Загрузка');
  });
});
