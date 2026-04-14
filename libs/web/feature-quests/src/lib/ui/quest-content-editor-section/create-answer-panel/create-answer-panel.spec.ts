import { FormControl, Validators } from '@angular/forms';
import { FormGroup } from '@angular/forms';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { CreateAnswerPanelComponent } from './create-answer-panel';

describe('CreateAnswerPanelComponent', () => {
  let fixture: ComponentFixture<CreateAnswerPanelComponent>;
  let component: CreateAnswerPanelComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateAnswerPanelComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(CreateAnswerPanelComponent);
    component = fixture.componentInstance;
  });

  function setRequiredInputs(
    overrides: Partial<{
      isAnswerSubmitting: boolean;
      isPageSubmitting: boolean;
      isQuestionUpdating: boolean;
      hasPendingDelete: boolean;
      answerTextErrorMessage: string | null;
      submitErrorMessage: string | null;
      isCorrect: boolean;
    }> = {}
  ): void {
    const form = new FormGroup({
      text: new FormControl('Новый ответ', { nonNullable: true }),
      isCorrect: new FormControl(overrides.isCorrect ?? false, {
        nonNullable: true
      })
    });

    if (overrides.answerTextErrorMessage) {
      form.controls.text.setErrors({ required: true });
      form.controls.text.markAsTouched();
    }

    fixture.componentRef.setInput('questionOrder', 2);
    fixture.componentRef.setInput('questionText', 'Что такое квест?');
    fixture.componentRef.setInput('form', form);
    fixture.componentRef.setInput('answerTextControl', form.controls.text);
    fixture.componentRef.setInput('isCorrectControl', form.controls.isCorrect);
    fixture.componentRef.setInput(
      'answerTextErrorMessage',
      overrides.answerTextErrorMessage ?? null
    );
    fixture.componentRef.setInput(
      'submitErrorMessage',
      overrides.submitErrorMessage ?? null
    );
    fixture.componentRef.setInput(
      'isAnswerSubmitting',
      overrides.isAnswerSubmitting ?? false
    );
    fixture.componentRef.setInput(
      'isPageSubmitting',
      overrides.isPageSubmitting ?? false
    );
    fixture.componentRef.setInput(
      'isQuestionUpdating',
      overrides.isQuestionUpdating ?? false
    );
    fixture.componentRef.setInput(
      'hasPendingDelete',
      overrides.hasPendingDelete ?? false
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

  it('delegates scroll, focus, and submission reset to captured child refs', () => {
    const scrollIntoView = vi.fn();
    const focus = vi.fn();
    const resetForm = vi.fn();

    fixture.componentRef.setInput('form', {
      getRawValue: () => ({ text: 'Ответ', isCorrect: true })
    } as never);

    (
      component as unknown as {
        panelElement?: { nativeElement: { scrollIntoView: typeof scrollIntoView } };
        answerTextInput?: { nativeElement: { focus: typeof focus } };
        formGroupDirective?: { resetForm: typeof resetForm };
      }
    ).panelElement = {
      nativeElement: { scrollIntoView }
    };
    (
      component as unknown as {
        panelElement?: { nativeElement: { scrollIntoView: typeof scrollIntoView } };
        answerTextInput?: { nativeElement: { focus: typeof focus } };
        formGroupDirective?: { resetForm: typeof resetForm };
      }
    ).answerTextInput = {
      nativeElement: { focus }
    };
    (
      component as unknown as {
        panelElement?: { nativeElement: { scrollIntoView: typeof scrollIntoView } };
        answerTextInput?: { nativeElement: { focus: typeof focus } };
        formGroupDirective?: { resetForm: typeof resetForm };
      }
    ).formGroupDirective = {
      resetForm
    };

    component.scrollIntoView();
    component.focusTextInput();
    component.resetSubmissionState();

    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'nearest'
    });
    expect(focus).toHaveBeenCalledWith({
      preventScroll: true
    });
    expect(resetForm).toHaveBeenCalledWith({
      text: 'Ответ',
      isCorrect: true
    });
  });

  it('shows answer text errors only after the field is touched', () => {
    const control = new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    });
    const matcher = (
      component as unknown as {
        answerTextErrorStateMatcher: {
          isErrorState(control: FormControl | null): boolean;
        };
      }
    ).answerTextErrorStateMatcher;

    expect(matcher.isErrorState(control)).toBe(false);

    control.markAsTouched();

    expect(matcher.isErrorState(control)).toBe(true);
  });

  it('keeps a valid or missing control out of the error state and tolerates missing child refs', () => {
    const validControl = new FormControl('Готово', {
      nonNullable: true,
      validators: [Validators.required]
    });
    const matcher = (
      component as unknown as {
        answerTextErrorStateMatcher: {
          isErrorState(control: FormControl | null): boolean;
        };
      }
    ).answerTextErrorStateMatcher;

    validControl.markAsTouched();

    expect(matcher.isErrorState(validControl)).toBe(false);
    expect(matcher.isErrorState(null)).toBe(false);
    expect(() => component.scrollIntoView()).not.toThrow();
    expect(() => component.focusTextInput()).not.toThrow();
    expect(() => component.resetSubmissionState()).not.toThrow();
  });

  it('tolerates environments where scroll and focus DOM methods are unavailable', () => {
    (
      component as unknown as {
        panelElement?: { nativeElement: { scrollIntoView?: undefined } };
        answerTextInput?: { nativeElement: { focus?: undefined } };
      }
    ).panelElement = {
      nativeElement: {}
    };
    (
      component as unknown as {
        panelElement?: { nativeElement: { scrollIntoView?: undefined } };
        answerTextInput?: { nativeElement: { focus?: undefined } };
      }
    ).answerTextInput = {
      nativeElement: {}
    };

    expect(() => component.scrollIntoView()).not.toThrow();
    expect(() => component.focusTextInput()).not.toThrow();
  });

  it('renders answer meta, checkbox state, validation errors, and loading copy', () => {
    setRequiredInputs({
      isAnswerSubmitting: true,
      submitErrorMessage: 'Не удалось создать ответ',
      isCorrect: true
    });

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const submitButton = nativeElement.querySelector(
      'button[type="submit"]'
    ) as HTMLButtonElement | null;
    const checkbox = nativeElement.querySelector(
      'input[type="checkbox"]'
    ) as HTMLInputElement | null;

    expect(nativeElement.textContent).toContain('Новый ответ');
    expect(nativeElement.textContent).toContain('Вопрос: #2');
    expect(nativeElement.textContent).toContain('Что такое квест?');
    expect(nativeElement.textContent).toContain('Не удалось создать ответ');
    expect(nativeElement.textContent).toContain('Сохраняем…');
    expect(checkbox?.checked).toBe(true);
    expect(submitButton?.disabled).toBe(true);
  });

  it('disables submit when page work is blocked and restores the default action label when idle', () => {
    setRequiredInputs({
      isPageSubmitting: true
    });

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const submitButton = nativeElement.querySelector(
      'button[type="submit"]'
    ) as HTMLButtonElement | null;

    expect(nativeElement.textContent).toContain('Создать ответ');
    expect(nativeElement.textContent).not.toContain('Сохраняем…');
    expect(submitButton?.disabled).toBe(true);
  });

  it('renders field errors, unchecked ordinary-answer state, and blocks submit on nested editor locks', () => {
    setRequiredInputs({
      isQuestionUpdating: true,
      hasPendingDelete: true,
      answerTextErrorMessage: 'Укажи текст ответа.',
      isCorrect: false
    });

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const submitButton = nativeElement.querySelector(
      'button[type="submit"]'
    ) as HTMLButtonElement | null;
    const checkbox = nativeElement.querySelector(
      'input[type="checkbox"]'
    ) as HTMLInputElement | null;

    expect(nativeElement.textContent).toContain('Текст ответа');
    expect(nativeElement.textContent).toContain(
      'Отметить ответ как правильный'
    );
    expect(checkbox?.checked).toBe(false);
    expect(submitButton?.disabled).toBe(true);
  });
});
