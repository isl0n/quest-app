import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { vi } from 'vitest';

import { CreateQuestionPanelComponent } from './create-question-panel';

describe('CreateQuestionPanelComponent', () => {
  let fixture: ComponentFixture<CreateQuestionPanelComponent>;
  let component: CreateQuestionPanelComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateQuestionPanelComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(CreateQuestionPanelComponent);
    component = fixture.componentInstance;
  });

  function setRequiredInputs(
    overrides: Partial<{
      isQuestionSubmitting: boolean;
      isPageSubmitting: boolean;
      questionTextErrorMessage: string | null;
      questionOrderErrorMessage: string | null;
      submitErrorMessage: string | null;
    }> = {}
  ): void {
    const form = new FormGroup({
      text: new FormControl('Какой вопрос?', { nonNullable: true }),
      order: new FormControl(3, { nonNullable: true })
    });

    if (overrides.questionTextErrorMessage) {
      form.controls.text.setErrors({ required: true });
      form.controls.text.markAsTouched();
    }

    if (overrides.questionOrderErrorMessage) {
      form.controls.order.setErrors({ min: { min: 1, actual: 0 } });
      form.controls.order.markAsTouched();
    }

    fixture.componentRef.setInput('questTitle', 'Тестовый квест');
    fixture.componentRef.setInput('nextQuestionOrder', 4);
    fixture.componentRef.setInput('form', form);
    fixture.componentRef.setInput('questionTextControl', form.controls.text);
    fixture.componentRef.setInput('questionOrderControl', form.controls.order);
    fixture.componentRef.setInput(
      'questionTextErrorMessage',
      overrides.questionTextErrorMessage ?? null
    );
    fixture.componentRef.setInput(
      'questionOrderErrorMessage',
      overrides.questionOrderErrorMessage ?? null
    );
    fixture.componentRef.setInput(
      'submitErrorMessage',
      overrides.submitErrorMessage ?? null
    );
    fixture.componentRef.setInput(
      'isQuestionSubmitting',
      overrides.isQuestionSubmitting ?? false
    );
    fixture.componentRef.setInput(
      'isPageSubmitting',
      overrides.isPageSubmitting ?? false
    );
  }

  it('emits cancel and submit actions', () => {
    const cancelSpy = vi.spyOn(component.cancelRequested, 'emit');
    const submitSpy = vi.spyOn(component.submitForm, 'emit');
    const api = component as unknown as {
      handleCancel(): void;
      handleSubmit(): void;
    };

    api.handleCancel();
    api.handleSubmit();

    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(submitSpy).toHaveBeenCalledTimes(1);
  });

  it('delegates scroll and focus to the captured panel elements', () => {
    const scrollIntoView = vi.fn();
    const focus = vi.fn();

    (
      component as unknown as {
        panelElement?: { nativeElement: { scrollIntoView: typeof scrollIntoView } };
        questionTextInput?: { nativeElement: { focus: typeof focus } };
      }
    ).panelElement = {
      nativeElement: { scrollIntoView }
    };
    (
      component as unknown as {
        panelElement?: { nativeElement: { scrollIntoView: typeof scrollIntoView } };
        questionTextInput?: { nativeElement: { focus: typeof focus } };
      }
    ).questionTextInput = {
      nativeElement: { focus }
    };

    component.scrollIntoView();
    component.focusTextInput();

    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start'
    });
    expect(focus).toHaveBeenCalledWith({
      preventScroll: true
    });
  });

  it('tolerates missing panel refs when scroll and focus are requested early', () => {
    expect(() => component.scrollIntoView()).not.toThrow();
    expect(() => component.focusTextInput()).not.toThrow();
  });

  it('tolerates environments where scroll and focus DOM methods are unavailable', () => {
    (
      component as unknown as {
        panelElement?: { nativeElement: { scrollIntoView?: undefined } };
        questionTextInput?: { nativeElement: { focus?: undefined } };
      }
    ).panelElement = {
      nativeElement: {}
    };
    (
      component as unknown as {
        panelElement?: { nativeElement: { scrollIntoView?: undefined } };
        questionTextInput?: { nativeElement: { focus?: undefined } };
      }
    ).questionTextInput = {
      nativeElement: {}
    };

    expect(() => component.scrollIntoView()).not.toThrow();
    expect(() => component.focusTextInput()).not.toThrow();
  });

  it('renders meta copy, validation errors, and loading submit state', () => {
    setRequiredInputs({
      isQuestionSubmitting: true,
      submitErrorMessage: 'Не удалось создать вопрос'
    });

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const submitButton = nativeElement.querySelector(
      'button[type="submit"]'
    ) as HTMLButtonElement | null;

    expect(nativeElement.textContent).toContain('Новый вопрос');
    expect(nativeElement.textContent).toContain('Квест: Тестовый квест');
    expect(nativeElement.textContent).toContain('Следующий порядок: 4');
    expect(nativeElement.textContent).toContain('Не удалось создать вопрос');
    expect(nativeElement.textContent).toContain('Сохраняем…');
    expect(submitButton?.disabled).toBe(true);
  });

  it('keeps submit enabled and shows the default action label when idle', () => {
    setRequiredInputs({
      isPageSubmitting: false,
      isQuestionSubmitting: false
    });

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const submitButton = nativeElement.querySelector(
      'button[type="submit"]'
    ) as HTMLButtonElement | null;

    expect(nativeElement.textContent).toContain('Создать вопрос');
    expect(nativeElement.textContent).not.toContain('Сохраняем…');
    expect(submitButton?.disabled).toBe(false);
  });

  it('renders field-level errors and disables submit while the page is already submitting', () => {
    setRequiredInputs({
      isPageSubmitting: true,
      questionTextErrorMessage: 'Укажи текст вопроса.',
      questionOrderErrorMessage: 'Порядок должен быть не меньше 1.'
    });

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const submitButton = nativeElement.querySelector(
      'button[type="submit"]'
    ) as HTMLButtonElement | null;

    expect(nativeElement.textContent).toContain('Текст вопроса');
    expect(nativeElement.textContent).toContain('Порядок');
    expect(submitButton?.disabled).toBe(true);
  });
});
