import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { vi } from 'vitest';

import type { AnswerAdminFieldsFragment } from '@quest-app/web-data-access-gql';

import { QuestionDetailsBlockComponent } from './question-details-block';

const answerFixture: AnswerAdminFieldsFragment = {
  __typename: 'Answer',
  id: 'answer-1',
  questionId: 'question-1',
  text: 'Правильный ответ',
  isCorrect: true
};

describe('QuestionDetailsBlockComponent', () => {
  let fixture: ComponentFixture<QuestionDetailsBlockComponent>;
  let component: QuestionDetailsBlockComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuestionDetailsBlockComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(QuestionDetailsBlockComponent);
    component = fixture.componentInstance;
  });

  function setRequiredInputs(
    overrides: Partial<{
      answers: readonly AnswerAdminFieldsFragment[];
      isEditing: boolean;
      isAnswerCreateOpen: boolean;
      editingAnswerId: string | null;
      deletingAnswerId: string | null;
      isDeleting: boolean;
      hasPendingDelete: boolean;
      isQuestionSubmitting: boolean;
      isQuestionUpdating: boolean;
      isAnswerSubmitting: boolean;
      isAnswerUpdating: boolean;
      isPageSubmitting: boolean;
      questionTextErrorMessage: string | null;
      questionOrderErrorMessage: string | null;
      answerTextErrorMessage: string | null;
      answerUpdateTextErrorMessage: string | null;
      submitErrorMessage: string | null;
      answerSubmitErrorMessage: string | null;
      answerUpdateSubmitErrorMessage: string | null;
    }> = {}
  ): void {
    const questionForm = new FormGroup({
      text: new FormControl('Текст вопроса', { nonNullable: true }),
      order: new FormControl(2, { nonNullable: true })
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
    fixture.componentRef.setInput('currentQuestionOrder', 2);
    fixture.componentRef.setInput('questionText', 'Что такое правильный ответ?');
    fixture.componentRef.setInput('answers', overrides.answers ?? [answerFixture]);
    fixture.componentRef.setInput('isEditing', overrides.isEditing ?? false);
    fixture.componentRef.setInput(
      'isAnswerCreateOpen',
      overrides.isAnswerCreateOpen ?? false
    );
    fixture.componentRef.setInput(
      'editingAnswerId',
      overrides.editingAnswerId ?? null
    );
    fixture.componentRef.setInput(
      'deletingAnswerId',
      overrides.deletingAnswerId ?? null
    );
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
    fixture.componentRef.setInput(
      'questionTextErrorMessage',
      overrides.questionTextErrorMessage ?? null
    );
    fixture.componentRef.setInput(
      'questionOrderErrorMessage',
      overrides.questionOrderErrorMessage ?? null
    );
    fixture.componentRef.setInput(
      'answerTextErrorMessage',
      overrides.answerTextErrorMessage ?? null
    );
    fixture.componentRef.setInput(
      'answerUpdateTextErrorMessage',
      overrides.answerUpdateTextErrorMessage ?? null
    );
    fixture.componentRef.setInput(
      'submitErrorMessage',
      overrides.submitErrorMessage ?? null
    );
    fixture.componentRef.setInput(
      'answerSubmitErrorMessage',
      overrides.answerSubmitErrorMessage ?? null
    );
    fixture.componentRef.setInput(
      'answerUpdateSubmitErrorMessage',
      overrides.answerUpdateSubmitErrorMessage ?? null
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
      'isAnswerUpdating',
      overrides.isAnswerUpdating ?? false
    );
    fixture.componentRef.setInput(
      'isPageSubmitting',
      overrides.isPageSubmitting ?? false
    );
    fixture.componentRef.setInput(
      'hasPendingDelete',
      overrides.hasPendingDelete ?? false
    );
    fixture.componentRef.setInput('isDeleting', overrides.isDeleting ?? false);
  }

  it('delegates answer-create scrolling and focus to the child panel', () => {
    const scrollAnswerCreateIntoView = vi.fn();
    const focusAnswerCreateTextInput = vi.fn();

    (
      component as unknown as {
        answerCreatePanel?: {
          scrollIntoView: typeof scrollAnswerCreateIntoView;
          focusTextInput: typeof focusAnswerCreateTextInput;
        };
      }
    ).answerCreatePanel = {
      scrollIntoView: scrollAnswerCreateIntoView,
      focusTextInput: focusAnswerCreateTextInput
    };

    component.scrollAnswerCreateIntoView();
    component.focusAnswerCreateTextInput();

    expect(scrollAnswerCreateIntoView).toHaveBeenCalledTimes(1);
    expect(focusAnswerCreateTextInput).toHaveBeenCalledTimes(1);
  });

  it('tolerates missing answer-create panel refs and empty editing ids', () => {
    const api = component as unknown as {
      isAnswerEditing(answerId: string): boolean;
      isAnswerDeleting(answerId: string): boolean;
    };

    expect(() => component.scrollAnswerCreateIntoView()).not.toThrow();
    expect(() => component.focusAnswerCreateTextInput()).not.toThrow();
    expect(api.isAnswerEditing('answer-1')).toBe(false);
    expect(api.isAnswerDeleting('answer-1')).toBe(false);
  });

  it('derives answer editing and deleting state from the current ids', () => {
    fixture.componentRef.setInput('editingAnswerId', 'answer-1');
    fixture.componentRef.setInput('deletingAnswerId', 'answer-2');

    const api = component as unknown as {
      isAnswerEditing(answerId: string): boolean;
      isAnswerDeleting(answerId: string): boolean;
    };

    expect(api.isAnswerEditing('answer-1')).toBe(true);
    expect(api.isAnswerEditing('answer-2')).toBe(false);
    expect(api.isAnswerDeleting('answer-2')).toBe(true);
    expect(api.isAnswerDeleting('answer-1')).toBe(false);
  });

  it('re-emits question and answer actions', () => {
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

  it('renders the empty-answer state and the default question action labels', () => {
    setRequiredInputs({
      answers: []
    });

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;

    expect(nativeElement.textContent).toContain('У этого вопроса пока нет ответов.');
    expect(nativeElement.textContent).toContain('Изменить вопрос');
    expect(nativeElement.textContent).toContain('Добавить ответ');
    expect(nativeElement.textContent).toContain('Удалить вопрос');
  });

  it('renders editing, deleting, and nested editor branches when the corresponding state is active', () => {
    setRequiredInputs({
      isEditing: true,
      isAnswerCreateOpen: true,
      editingAnswerId: 'answer-1',
      deletingAnswerId: 'answer-1',
      isDeleting: true,
      hasPendingDelete: true
    });

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const questionEditButton = nativeElement.querySelector(
      '.qa-quest-edit__question-actions button:nth-of-type(1)'
    ) as HTMLButtonElement | null;
    const answerCreateButton = nativeElement.querySelector(
      '.qa-quest-edit__question-actions button:nth-of-type(2)'
    ) as HTMLButtonElement | null;
    const questionDeleteButton = nativeElement.querySelector(
      '.qa-quest-edit__question-delete'
    ) as HTMLButtonElement | null;
    const answerEditButton = nativeElement.querySelector(
      '.qa-quest-edit__answer-edit-action'
    ) as HTMLButtonElement | null;
    const answerDeleteButton = nativeElement.querySelector(
      '.qa-quest-edit__answer-delete-action'
    ) as HTMLButtonElement | null;

    expect(nativeElement.textContent).toContain('Правильный');
    expect(nativeElement.textContent).toContain('Скрыть редактор');
    expect(nativeElement.textContent).toContain('Удаляем…');
    expect(nativeElement.textContent).toContain('Скрыть форму ответа');
    expect(nativeElement.querySelector('qa-answer-edit-form')).not.toBeNull();
    expect(nativeElement.querySelector('qa-question-edit-form')).not.toBeNull();
    expect(nativeElement.querySelector('qa-create-answer-panel')).not.toBeNull();
    expect(questionEditButton?.disabled).toBe(true);
    expect(answerCreateButton?.disabled).toBe(true);
    expect(questionDeleteButton?.disabled).toBe(true);
    expect(answerEditButton?.disabled).toBe(true);
    expect(answerDeleteButton?.disabled).toBe(true);
  });

  it('renders the ordinary-answer branch with enabled actions when no pending work blocks the row', () => {
    setRequiredInputs({
      answers: [
        {
          ...answerFixture,
          id: 'answer-2',
          text: 'Обычный ответ',
          isCorrect: false
        }
      ]
    });

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const answerEditButton = nativeElement.querySelector(
      '.qa-quest-edit__answer-edit-action'
    ) as HTMLButtonElement | null;
    const answerDeleteButton = nativeElement.querySelector(
      '.qa-quest-edit__answer-delete-action'
    ) as HTMLButtonElement | null;
    const questionEditButton = nativeElement.querySelector(
      '.qa-quest-edit__question-actions button:nth-of-type(1)'
    ) as HTMLButtonElement | null;

    expect(nativeElement.textContent).toContain('Обычный');
    expect(nativeElement.textContent).toContain('Изменить ответ');
    expect(nativeElement.textContent).toContain('Удалить ответ');
    expect(answerEditButton?.disabled).toBe(false);
    expect(answerDeleteButton?.disabled).toBe(false);
    expect(questionEditButton?.disabled).toBe(false);
  });

  it('disables question and answer actions for every pending guard branch', () => {
    const pendingFlags = [
      'isQuestionSubmitting',
      'isQuestionUpdating',
      'isAnswerSubmitting',
      'isAnswerUpdating',
      'isPageSubmitting',
      'hasPendingDelete'
    ] as const;

    for (const flag of pendingFlags) {
      setRequiredInputs({
        [flag]: true
      });

      fixture.detectChanges();

      const nativeElement = fixture.nativeElement as HTMLElement;
      const questionEditButton = nativeElement.querySelector(
        '.qa-quest-edit__question-actions button:nth-of-type(1)'
      ) as HTMLButtonElement | null;
      const answerCreateButton = nativeElement.querySelector(
        '.qa-quest-edit__question-actions button:nth-of-type(2)'
      ) as HTMLButtonElement | null;
      const questionDeleteButton = nativeElement.querySelector(
        '.qa-quest-edit__question-delete'
      ) as HTMLButtonElement | null;
      const answerEditButton = nativeElement.querySelector(
        '.qa-quest-edit__answer-edit-action'
      ) as HTMLButtonElement | null;
      const answerDeleteButton = nativeElement.querySelector(
        '.qa-quest-edit__answer-delete-action'
      ) as HTMLButtonElement | null;

      expect(questionEditButton?.disabled).toBe(true);
      expect(answerCreateButton?.disabled).toBe(true);
      expect(questionDeleteButton?.disabled).toBe(true);
      expect(answerEditButton?.disabled).toBe(true);
      expect(answerDeleteButton?.disabled).toBe(true);
    }
  });

  it('renders nested submit-error branches when all editor surfaces are open', () => {
    setRequiredInputs({
      isEditing: true,
      isAnswerCreateOpen: true,
      editingAnswerId: 'answer-1',
      submitErrorMessage: 'Не удалось сохранить вопрос',
      answerSubmitErrorMessage: 'Не удалось создать ответ',
      answerUpdateSubmitErrorMessage: 'Не удалось обновить ответ'
    });

    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;

    expect(nativeElement.textContent).toContain('Не удалось сохранить вопрос');
    expect(nativeElement.textContent).toContain('Не удалось создать ответ');
    expect(nativeElement.textContent).toContain('Не удалось обновить ответ');
    expect(nativeElement.querySelector('qa-question-edit-form')).not.toBeNull();
    expect(nativeElement.querySelector('qa-create-answer-panel')).not.toBeNull();
    expect(nativeElement.querySelector('qa-answer-edit-form')).not.toBeNull();
  });
});
