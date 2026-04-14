import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { QaErrorBlockComponent } from './error-block';

@Component({
  standalone: true,
  imports: [QaErrorBlockComponent],
  template: `
    <qa-error-block title="Ошибка без текста">
      <button qaErrorActions type="button">Доп. действие</button>
    </qa-error-block>
  `
})
class ErrorBlockProjectionHostComponent {}

describe('QaErrorBlockComponent', () => {
  it('renders custom title and message and emits retry', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [QaErrorBlockComponent]
    }).createComponent(QaErrorBlockComponent);

    fixture.componentRef.setInput('title', 'Ошибка загрузки');
    fixture.componentRef.setInput('message', 'Попробуйте ещё раз позже');
    fixture.detectChanges();

    const retrySpy = vi.fn();
    fixture.componentInstance.retry.subscribe(retrySpy);

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.click();

    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Ошибка загрузки');
    expect(text).toContain('Попробуйте ещё раз позже');
    expect(retrySpy).toHaveBeenCalledTimes(1);
  });

  it('hides the message block when the message is absent and keeps projected actions visible', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [ErrorBlockProjectionHostComponent]
    }).createComponent(ErrorBlockProjectionHostComponent);

    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    const message = fixture.nativeElement.querySelector('.qa-error-block__message');

    expect(text).toContain('Ошибка без текста');
    expect(text).toContain('Доп. действие');
    expect(message).toBeNull();
  });
});
