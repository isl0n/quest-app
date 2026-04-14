import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { QaPageHeaderComponent } from './page-header';

@Component({
  standalone: true,
  imports: [QaPageHeaderComponent],
  template: `
    <qa-page-header
      title="Заголовок"
      subtitle="Подзаголовок"
    >
      <button qaPageActions type="button">Действие</button>
    </qa-page-header>
  `
})
class TestHostComponent {}

describe('QaPageHeaderComponent', () => {
  it('renders title, subtitle, and projected actions', async () => {
    const fixture = TestBed.configureTestingModule({
      imports: [TestHostComponent]
    }).createComponent(TestHostComponent);

    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Заголовок');
    expect(text).toContain('Подзаголовок');
    expect(text).toContain('Действие');
  });
});
