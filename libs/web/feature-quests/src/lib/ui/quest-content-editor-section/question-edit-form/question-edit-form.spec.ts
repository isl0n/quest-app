import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { vi } from 'vitest';

import { QuestionEditFormComponent } from './question-edit-form';

describe('QuestionEditFormComponent', () => {
  let fixture: ComponentFixture<QuestionEditFormComponent>;
  let component: QuestionEditFormComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuestionEditFormComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(QuestionEditFormComponent);
    component = fixture.componentInstance;
  });

  function setRequiredInputs(
    overrides: Partial<{
      isQuestionUpdating: boolean;
      isQuestionSubmitting: boolean;
      isPageSubmitting: boolean;
      hasPendingDelete: boolean;
      questionTextErrorMessage: string | null;
      questionOrderErrorMessage: string | null;
      submitErrorMessage: string | null;
    }> = {}
  ): void {
    const form = new FormGroup({
      text: new FormControl('Новый текст вопроса', { nonNullable: true }),
      order: new FormControl(2, { nonNullable: true })
    });

    if (overrides.questionTextErrorMessage) {
      form.controls.text.setErrors({ required: true });
      form.controls.text.markAsTouched();
    }

    if (overrides.questionOrderErrorMessage) {
      form.controls.order.setErrors({ min: { min: 1, actual: 0 } });
      form.controls.order.markAsTouched();
    }

    fixture.componentRef.setInput('questionId', 'question-12');
    fixture.componentRef.setInput('currentQuestionOrder', 7);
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
      'isQuestionUpdating',
      overrides.isQuestionUpdating ?? false
    );
    fixture.componentRef.setInput(
      'isQuestionSubmitting',
      overrides.isQuestionSubmitting ?? false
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

  it('renders edit meta, validation errors, and loading submit state', () => {
    setRequiredInputs({
      isQuestionUpdating: true,
      submitErrorMessage: 'Не удалось сохранить вопрос'
    });

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const submitButton = nativeElement.querySelector(
      'button[type="submit"]'
    ) as HTMLButtonElement | null;

    expect(nativeElement.textContent).toContain('Редактирование вопроса');
    expect(nativeElement.textContent).toContain('Код: question-12');
    expect(nativeElement.textContent).toContain('Текущий порядок: 7');
    expect(nativeElement.textContent).toContain('Не удалось сохранить вопрос');
    expect(nativeElement.textContent).toContain('Сохраняем…');
    expect(submitButton?.disabled).toBe(true);
  });

  it('shows the default save action label when no background work is active', () => {
    setRequiredInputs();

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const submitButton = nativeElement.querySelector(
      'button[type="submit"]'
    ) as HTMLButtonElement | null;

    expect(nativeElement.textContent).toContain('Сохранить вопрос');
    expect(nativeElement.textContent).not.toContain('Сохраняем…');
    expect(submitButton?.disabled).toBe(false);
  });

  it('renders field-level errors and disables submit while delete or page locks are active', () => {
    setRequiredInputs({
      isPageSubmitting: true,
      hasPendingDelete: true,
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
