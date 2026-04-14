import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { QaEmptyStateComponent } from './empty-state';

@Component({
  standalone: true,
  imports: [QaEmptyStateComponent],
  template: `
    <qa-empty-state
      title="Пока пусто"
      message="Добавьте первую запись"
      icon="search_off"
    >
      <button qaEmptyActions type="button">Создать</button>
    </qa-empty-state>
  `
})
class TestHostComponent {}

describe('QaEmptyStateComponent', () => {
  it('renders icon, message, and projected actions', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [TestHostComponent]
    }).createComponent(TestHostComponent);

    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Пока пусто');
    expect(text).toContain('Добавьте первую запись');
    expect(text).toContain('search_off');
    expect(text).toContain('Создать');
  });
});
