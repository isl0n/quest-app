import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { AnswerEditFormComponent } from './answer-edit-form';

describe('AnswerEditFormComponent', () => {
  let fixture: ComponentFixture<AnswerEditFormComponent>;
  let component: AnswerEditFormComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AnswerEditFormComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(AnswerEditFormComponent);
    component = fixture.componentInstance;
  });

  function setRequiredInputs(
    overrides: Partial<{
      isAnswerUpdating: boolean;
      isQuestionSubmitting: boolean;
      isQuestionUpdating: boolean;
      isAnswerSubmitting: boolean;
      isPageSubmitting: boolean;
      hasPendingDelete: boolean;
      answerTextErrorMessage: string | null;
      submitErrorMessage: string | null;
      isCorrect: boolean;
    }> = {}
  ): void {
    const form = new FormGroup({
      text: new FormControl('Исправленный ответ', { nonNullable: true }),
      isCorrect: new FormControl(overrides.isCorrect ?? false, {
        nonNullable: true
      })
    });

    if (overrides.answerTextErrorMessage) {
      form.controls.text.setErrors({ required: true });
      form.controls.text.markAsTouched();
    }

    fixture.componentRef.setInput('answerId', 'answer-7');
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
      'isAnswerUpdating',
      overrides.isAnswerUpdating ?? false
    );
    fixture.componentRef.setInput(
      'isQuestionSubmitting',
      overrides.isQuestionSubmitting ?? false
    );
    fixture.componentRef.setInput(
      'isQuestionUpdating',
      overrides.isQuestionUpdating ?? false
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
      'hasPendingDelete',
      overrides.hasPendingDelete ?? false
    );
  }

  it('emits cancel and submit actions', () => {
    const cancelSpy = vi.spyOn(component.cancelEdit, 'emit');
    const submitSpy = vi.spyOn(component.submitEdit, 'emit');
    const api = component as unknown as {
      handleCancel(): void;
      handleSubmit(): void;
    };

    api.handleCancel();
    api.handleSubmit();

    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(submitSpy).toHaveBeenCalledTimes(1);
  });

  it('shows answer text errors only after touch', () => {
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

  it('keeps valid or missing controls out of the error state', () => {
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
  });

  it('renders edit copy, checkbox state, validation errors, and loading state', () => {
    setRequiredInputs({
      isAnswerUpdating: true,
      submitErrorMessage: 'Не удалось сохранить ответ',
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

    expect(nativeElement.textContent).toContain('Редактирование ответа');
    expect(nativeElement.textContent).toContain('Код ответа: answer-7');
    expect(nativeElement.textContent).toContain('Не удалось сохранить ответ');
    expect(nativeElement.textContent).toContain('Сохраняем…');
    expect(checkbox?.checked).toBe(true);
    expect(submitButton?.disabled).toBe(true);
  });

  it('shows the default action label when the form is idle', () => {
    setRequiredInputs();

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const submitButton = nativeElement.querySelector(
      'button[type="submit"]'
    ) as HTMLButtonElement | null;

    expect(nativeElement.textContent).toContain('Сохранить ответ');
    expect(nativeElement.textContent).not.toContain('Сохраняем…');
    expect(submitButton?.disabled).toBe(false);
  });

  it('renders validation copy and disables submit for every non-update pending guard', () => {
    const pendingFlags = [
      'isQuestionSubmitting',
      'isQuestionUpdating',
      'isAnswerSubmitting',
      'isPageSubmitting',
      'hasPendingDelete'
    ] as const;

    for (const flag of pendingFlags) {
      setRequiredInputs({
        answerTextErrorMessage: 'Введите текст ответа',
        [flag]: true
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
      expect(nativeElement.textContent).toContain('Отметить ответ как правильный');
      expect(checkbox?.checked).toBe(false);
      expect(submitButton?.disabled).toBe(true);
    }
  });
});
