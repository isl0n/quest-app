import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { QaCompactPaginatorComponent } from './compact-paginator';

describe('QaCompactPaginatorComponent', () => {
  let fixture: ComponentFixture<QaCompactPaginatorComponent>;
  let component: QaCompactPaginatorComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QaCompactPaginatorComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(QaCompactPaginatorComponent);
    component = fixture.componentInstance;
  });

  it('emits previous and next only when navigation is allowed', () => {
    const previousEmitSpy = vi.spyOn(component.previous, 'emit');
    const nextEmitSpy = vi.spyOn(component.next, 'emit');

    fixture.componentRef.setInput('canGoPrevious', true);
    fixture.componentRef.setInput('canGoNext', true);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('button');

    buttons[0].click();
    buttons[1].click();

    expect(previousEmitSpy).toHaveBeenCalledTimes(1);
    expect(nextEmitSpy).toHaveBeenCalledTimes(1);
  });

  it('does not emit navigation events while disabled', () => {
    const previousEmitSpy = vi.spyOn(component.previous, 'emit');
    const nextEmitSpy = vi.spyOn(component.next, 'emit');

    fixture.componentRef.setInput('canGoPrevious', true);
    fixture.componentRef.setInput('canGoNext', true);
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('button');
    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;

    buttons[0].click();
    buttons[1].click();

    expect(previousEmitSpy).not.toHaveBeenCalled();
    expect(nextEmitSpy).not.toHaveBeenCalled();
    expect(select.disabled).toBe(true);
  });

  it('emits pageSizeChange for valid numeric values and ignores invalid input', () => {
    const pageSizeChangeSpy = vi.spyOn(component.pageSizeChange, 'emit');

    fixture.componentRef.setInput('pageSize', 10);
    fixture.componentRef.setInput('pageSizeOptions', [10, 20, 50]);
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    select.value = '20';
    select.dispatchEvent(new Event('change'));

    (component as unknown as { onPageSizeSelectChange(event: Event): void }).onPageSizeSelectChange({
      target: { value: 'not-a-number' },
    } as unknown as Event);

    expect(pageSizeChangeSpy).toHaveBeenCalledTimes(1);
    expect(pageSizeChangeSpy).toHaveBeenCalledWith(20);
  });

  it('renders custom labels and disables navigation buttons when movement is unavailable', () => {
    fixture.componentRef.setInput('pageLabel', 'Стр.');
    fixture.componentRef.setInput('pageSizeLabel', 'Показать');
    fixture.componentRef.setInput('previousLabel', 'Назад');
    fixture.componentRef.setInput('nextLabel', 'Вперёд');
    fixture.componentRef.setInput('pageNumber', 4);
    fixture.componentRef.setInput('pageSize', 50);
    fixture.componentRef.setInput('pageSizeOptions', [10, 50, 100]);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    const text = fixture.nativeElement.textContent ?? '';

    expect(text).toContain('Стр.');
    expect(text).toContain('4');
    expect(text).toContain('Показать');
    expect(buttons[0]?.getAttribute('aria-label')).toBe('Назад');
    expect(buttons[0]?.title).toBe('Назад');
    expect(buttons[1]?.getAttribute('aria-label')).toBe('Вперёд');
    expect(buttons[1]?.title).toBe('Вперёд');
    expect(buttons[0]?.disabled).toBe(true);
    expect(buttons[1]?.disabled).toBe(true);
    expect(select.getAttribute('aria-label')).toBe('Показать');
    expect(Array.from(select.options).map((option) => option.value)).toEqual(['10', '50', '100']);
  });

  it('ignores direct previous/next clicks when movement is unavailable and skips page-size updates for missing targets', () => {
    const previousEmitSpy = vi.spyOn(component.previous, 'emit');
    const nextEmitSpy = vi.spyOn(component.next, 'emit');
    const pageSizeChangeSpy = vi.spyOn(component.pageSizeChange, 'emit');

    fixture.detectChanges();

    (
      component as unknown as {
        onPreviousClick(): void;
        onNextClick(): void;
        onPageSizeSelectChange(event: Event): void;
      }
    ).onPreviousClick();
    (
      component as unknown as {
        onPreviousClick(): void;
        onNextClick(): void;
        onPageSizeSelectChange(event: Event): void;
      }
    ).onNextClick();
    (
      component as unknown as {
        onPreviousClick(): void;
        onNextClick(): void;
        onPageSizeSelectChange(event: Event): void;
      }
    ).onPageSizeSelectChange({ target: null } as unknown as Event);

    expect(previousEmitSpy).not.toHaveBeenCalled();
    expect(nextEmitSpy).not.toHaveBeenCalled();
    expect(pageSizeChangeSpy).not.toHaveBeenCalled();
  });
});
