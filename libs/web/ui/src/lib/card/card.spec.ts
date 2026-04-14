import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { QaCardComponent } from './card';

@Component({
  standalone: true,
  imports: [QaCardComponent],
  template: '<qa-card><strong>Текст карточки</strong></qa-card>'
})
class HostComponent {}

describe('QaCardComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('projects arbitrary card content', () => {
    expect(fixture.nativeElement.textContent).toContain('Текст карточки');
    expect(fixture.nativeElement.querySelector('strong')).toBeTruthy();
  });
});
