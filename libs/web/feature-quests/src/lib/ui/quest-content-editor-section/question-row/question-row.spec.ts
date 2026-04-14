import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { vi } from 'vitest';

import type { AnswerAdminFieldsFragment } from '@quest-app/web-data-access-gql';

import { QuestionRowComponent } from './question-row';

const answerFixture: AnswerAdminFieldsFragment = {
  __typename: 'Answer',
  id: 'answer-1',
  questionId: 'question-1',
  text: 'Правильный ответ',
  isCorrect: true
};

describe('QuestionRowComponent', () => {
  let fixture: ComponentFixture<QuestionRowComponent>;
  let component: QuestionRowComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuestionRowComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(QuestionRowComponent);
    component = fixture.componentInstance;
  });

  function setRequiredInputs(isExpanded: boolean): void {
    const questionForm = new FormGroup({
      text: new FormControl('Текст вопроса', { nonNullable: true }),
      order: new FormControl(1, { nonNullable: true })
    });
    const answerCreateForm = new FormGroup({
      text: new FormControl('Новый ответ', { nonNullable: true }),
      isCorrect: new FormControl(false, { nonNullable: true })
    });
    const answerUpdateForm = new FormGroup({
      text: new FormControl('Исправленный ответ', { nonNullable: true }),
      isCorrect: new FormControl(true, { nonNullable: true })
    });

    fixture.componentRef.setInput('questionId', 'question-1');
    fixture.componentRef.setInput('questionOrder', 1);
    fixture.componentRef.setInput('questionText', 'Текст вопроса');
    fixture.componentRef.setInput('answerCount', 1);
    fixture.componentRef.setInput('correctAnswerCount', 1);
    fixture.componentRef.setInput('answers', [answerFixture]);
    fixture.componentRef.setInput('isExpanded', isExpanded);
    fixture.componentRef.setInput('isEditing', false);
    fixture.componentRef.setInput('isAnswerCreateOpen', false);
    fixture.componentRef.setInput('editingAnswerId', null);
    fixture.componentRef.setInput('deletingAnswerId', null);
    fixture.componentRef.setInput('form', questionForm);
    fixture.componentRef.setInput('questionTextControl', questionForm.controls.text);
    fixture.componentRef.setInput('questionOrderControl', questionForm.controls.order);
    fixture.componentRef.setInput('answerCreateForm', answerCreateForm);
    fixture.componentRef.setInput('answerTextControl', answerCreateForm.controls.text);
    fixture.componentRef.setInput('isCorrectControl', answerCreateForm.controls.isCorrect);
    fixture.componentRef.setInput('answerUpdateForm', answerUpdateForm);
    fixture.componentRef.setInput(
      'answerUpdateTextControl',
      answerUpdateForm.controls.text
    );
    fixture.componentRef.setInput(
      'answerUpdateIsCorrectControl',
      answerUpdateForm.controls.isCorrect
    );
    fixture.componentRef.setInput('questionTextErrorMessage', null);
    fixture.componentRef.setInput('questionOrderErrorMessage', null);
    fixture.componentRef.setInput('answerTextErrorMessage', null);
    fixture.componentRef.setInput('answerUpdateTextErrorMessage', null);
    fixture.componentRef.setInput('submitErrorMessage', null);
    fixture.componentRef.setInput('answerSubmitErrorMessage', null);
    fixture.componentRef.setInput('answerUpdateSubmitErrorMessage', null);
    fixture.componentRef.setInput('isQuestionSubmitting', false);
    fixture.componentRef.setInput('isQuestionUpdating', false);
    fixture.componentRef.setInput('isAnswerSubmitting', false);
    fixture.componentRef.setInput('isAnswerUpdating', false);
    fixture.componentRef.setInput('isPageSubmitting', false);
    fixture.componentRef.setInput('hasPendingDelete', false);
    fixture.componentRef.setInput('isDeleting', false);
  }

  it('delegates answer-create scrolling and focus to the details block', () => {
    const scrollAnswerCreateIntoView = vi.fn();
    const focusAnswerCreateTextInput = vi.fn();

    (
      component as unknown as {
        detailsBlock?: {
          scrollAnswerCreateIntoView: typeof scrollAnswerCreateIntoView;
          focusAnswerCreateTextInput: typeof focusAnswerCreateTextInput;
        };
      }
    ).detailsBlock = {
      scrollAnswerCreateIntoView,
      focusAnswerCreateTextInput
    };

    component.scrollAnswerCreateIntoView();
    component.focusAnswerCreateTextInput();

    expect(scrollAnswerCreateIntoView).toHaveBeenCalledTimes(1);
    expect(focusAnswerCreateTextInput).toHaveBeenCalledTimes(1);
  });

  it('tolerates missing details block when answer-create helpers fire before view init', () => {
    expect(() => component.scrollAnswerCreateIntoView()).not.toThrow();
    expect(() => component.focusAnswerCreateTextInput()).not.toThrow();
  });

  it('re-emits row-level question and answer actions', () => {
    const toggleSpy = vi.spyOn(component.toggleRequested, 'emit');
    const startEditSpy = vi.spyOn(component.startEdit, 'emit');
    const startAnswerEditSpy = vi.spyOn(component.startAnswerEdit, 'emit');
    const toggleAnswerCreateSpy = vi.spyOn(component.toggleAnswerCreate, 'emit');
    const cancelAnswerCreateSpy = vi.spyOn(component.cancelAnswerCreate, 'emit');
    const submitAnswerCreateSpy = vi.spyOn(component.submitAnswerCreate, 'emit');
    const cancelAnswerEditSpy = vi.spyOn(component.cancelAnswerEdit, 'emit');
    const submitAnswerUpdateSpy = vi.spyOn(component.submitAnswerUpdate, 'emit');
    const confirmAnswerDeleteSpy = vi.spyOn(component.confirmAnswerDelete, 'emit');
    const confirmDeleteSpy = vi.spyOn(component.confirmDelete, 'emit');
    const cancelEditSpy = vi.spyOn(component.cancelEdit, 'emit');
    const submitEditSpy = vi.spyOn(component.submitEdit, 'emit');
    const api = component as unknown as {
      handleToggle(): void;
      handleStartEdit(): void;
      handleStartAnswerEdit(answer: AnswerAdminFieldsFragment): void;
      handleToggleAnswerCreate(): void;
      handleCancelAnswerCreate(): void;
      handleSubmitAnswerCreate(): void;
      handleCancelAnswerEdit(): void;
      handleSubmitAnswerUpdate(answerId: string): void;
      handleConfirmAnswerDelete(answer: AnswerAdminFieldsFragment): void;
      handleConfirmDelete(): void;
      handleCancelEdit(): void;
      handleSubmitEdit(): void;
    };

    api.handleToggle();
    api.handleStartEdit();
    api.handleStartAnswerEdit(answerFixture);
    api.handleToggleAnswerCreate();
    api.handleCancelAnswerCreate();
    api.handleSubmitAnswerCreate();
    api.handleCancelAnswerEdit();
    api.handleSubmitAnswerUpdate('answer-1');
    api.handleConfirmAnswerDelete(answerFixture);
    api.handleConfirmDelete();
    api.handleCancelEdit();
    api.handleSubmitEdit();

    expect(toggleSpy).toHaveBeenCalledTimes(1);
    expect(startEditSpy).toHaveBeenCalledTimes(1);
    expect(startAnswerEditSpy).toHaveBeenCalledWith(answerFixture);
    expect(toggleAnswerCreateSpy).toHaveBeenCalledTimes(1);
    expect(cancelAnswerCreateSpy).toHaveBeenCalledTimes(1);
    expect(submitAnswerCreateSpy).toHaveBeenCalledTimes(1);
    expect(cancelAnswerEditSpy).toHaveBeenCalledTimes(1);
    expect(submitAnswerUpdateSpy).toHaveBeenCalledWith('answer-1');
    expect(confirmAnswerDeleteSpy).toHaveBeenCalledWith(answerFixture);
    expect(confirmDeleteSpy).toHaveBeenCalledTimes(1);
    expect(cancelEditSpy).toHaveBeenCalledTimes(1);
    expect(submitEditSpy).toHaveBeenCalledTimes(1);
  });

  it('renders only the header while the row is collapsed', () => {
    setRequiredInputs(false);

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;

    expect(nativeElement.querySelector('qa-question-row-header')).not.toBeNull();
    expect(nativeElement.querySelector('qa-question-details-block')).toBeNull();
  });

  it('renders the details block when the row is expanded', () => {
    setRequiredInputs(true);

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;

    expect(nativeElement.querySelector('qa-question-details-block')).not.toBeNull();
  });

  it('re-emits toggle requests through the rendered header button', () => {
    setRequiredInputs(false);

    const toggleSpy = vi.spyOn(component.toggleRequested, 'emit');

    fixture.detectChanges();

    const toggleButton = fixture.nativeElement.querySelector(
      '.qa-quest-edit__question-toggle'
    ) as HTMLButtonElement | null;

    toggleButton?.click();

    expect(toggleSpy).toHaveBeenCalledTimes(1);
  });

  it('toggles the expanded row modifier class together with the details block visibility', () => {
    setRequiredInputs(false);

    fixture.detectChanges();

    const article = fixture.nativeElement.querySelector(
      '.qa-quest-edit__question-row'
    ) as HTMLElement | null;

    expect(article?.classList.contains('qa-quest-edit__question-row_expanded')).toBe(
      false
    );

    setRequiredInputs(true);
    fixture.detectChanges();

    expect(article?.classList.contains('qa-quest-edit__question-row_expanded')).toBe(
      true
    );
    expect(
      fixture.nativeElement.querySelector('qa-question-details-block')
    ).not.toBeNull();
  });

  it('passes expanded editing state through to the details surface', () => {
    setRequiredInputs(true);
    fixture.componentRef.setInput('isEditing', true);
    fixture.componentRef.setInput('isAnswerCreateOpen', true);
    fixture.componentRef.setInput('editingAnswerId', 'answer-1');
    fixture.componentRef.setInput('deletingAnswerId', 'answer-1');
    fixture.componentRef.setInput('isDeleting', true);
    fixture.componentRef.setInput('hasPendingDelete', true);

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;

    expect(nativeElement.textContent).toContain('Скрыть редактор');
    expect(nativeElement.textContent).toContain('Скрыть форму ответа');
    expect(nativeElement.textContent).toContain('Удаляем…');
    expect(nativeElement.querySelector('qa-question-details-block')).not.toBeNull();
  });
});
