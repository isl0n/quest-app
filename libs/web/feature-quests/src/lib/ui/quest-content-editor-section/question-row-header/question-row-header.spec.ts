import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { QuestionRowHeaderComponent } from './question-row-header';

describe('QuestionRowHeaderComponent', () => {
  let fixture: ComponentFixture<QuestionRowHeaderComponent>;
  let component: QuestionRowHeaderComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuestionRowHeaderComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(QuestionRowHeaderComponent);
    component = fixture.componentInstance;
  });

  function setRequiredInputs(isExpanded = false): void {
    fixture.componentRef.setInput('questionOrder', 5);
    fixture.componentRef.setInput('questionText', 'Как пройти этот квест?');
    fixture.componentRef.setInput('answerCount', 4);
    fixture.componentRef.setInput('correctAnswerCount', 1);
    fixture.componentRef.setInput('isExpanded', isExpanded);
  }

  it('emits toggle requests', () => {
    const toggleSpy = vi.spyOn(component.toggleRequested, 'emit');
    const api = component as unknown as {
      handleToggle(): void;
    };

    api.handleToggle();

    expect(toggleSpy).toHaveBeenCalledTimes(1);
  });

  it('re-emits toggle requests through the rendered button', () => {
    setRequiredInputs(false);

    const toggleSpy = vi.spyOn(component.toggleRequested, 'emit');

    fixture.detectChanges();

    const toggleButton = fixture.nativeElement.querySelector(
      'button'
    ) as HTMLButtonElement | null;

    toggleButton?.click();

    expect(toggleSpy).toHaveBeenCalledTimes(1);
  });

  it('renders compact question summary and collapsed toggle state', () => {
    setRequiredInputs(false);

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const toggleButton = nativeElement.querySelector(
      'button'
    ) as HTMLButtonElement | null;

    expect(nativeElement.textContent).toContain('#5');
    expect(nativeElement.textContent).toContain('Как пройти этот квест?');
    expect(nativeElement.textContent).toContain('Ответов: 4');
    expect(nativeElement.textContent).toContain('Правильных: 1');
    expect(nativeElement.textContent).toContain('Раскрыть');
    expect(toggleButton?.getAttribute('aria-expanded')).toBe('false');
  });

  it('switches the toggle copy when the row is expanded', () => {
    setRequiredInputs(true);

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const toggleButton = nativeElement.querySelector(
      'button'
    ) as HTMLButtonElement | null;

    expect(nativeElement.textContent).toContain('Свернуть');
    expect(toggleButton?.getAttribute('aria-expanded')).toBe('true');
  });

  it('renders zero-count summary values for another expanded payload', () => {
    fixture.componentRef.setInput('questionOrder', 12);
    fixture.componentRef.setInput('questionText', 'Без ответов пока'); 
    fixture.componentRef.setInput('answerCount', 0);
    fixture.componentRef.setInput('correctAnswerCount', 0);
    fixture.componentRef.setInput('isExpanded', true);

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;

    expect(nativeElement.textContent).toContain('#12');
    expect(nativeElement.textContent).toContain('Без ответов пока');
    expect(nativeElement.textContent).toContain('Ответов: 0');
    expect(nativeElement.textContent).toContain('Правильных: 0');
    expect(nativeElement.textContent).toContain('Свернуть');
  });
});
