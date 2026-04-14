import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { QaToastService } from '@quest-app/web-ui';

import { QuestContentEditorStore } from '../../data-access/quest-content-editor.store';
import { QuestContentEditorSectionComponent } from './quest-content-editor-section';

describe('QuestContentEditorSectionComponent', () => {
  let fixture: ComponentFixture<QuestContentEditorSectionComponent>;
  let component: QuestContentEditorSectionComponent;
  let storeMock: {
    items: ReturnType<typeof signal>;
    questionCount: ReturnType<typeof signal>;
    answerCount: ReturnType<typeof signal>;
    isLoading: ReturnType<typeof signal>;
    isRefreshing: ReturnType<typeof signal>;
    hasError: ReturnType<typeof signal>;
    errorMessage: ReturnType<typeof signal>;
    toggleQuestion: ReturnType<typeof vi.fn>;
    collapseAll: ReturnType<typeof vi.fn>;
    reload: ReturnType<typeof vi.fn>;
    refresh: ReturnType<typeof vi.fn>;
    createQuestion: ReturnType<typeof vi.fn>;
    updateQuestion: ReturnType<typeof vi.fn>;
    deleteQuestion: ReturnType<typeof vi.fn>;
    createAnswer: ReturnType<typeof vi.fn>;
    updateAnswer: ReturnType<typeof vi.fn>;
    deleteAnswer: ReturnType<typeof vi.fn>;
  };
  let toastMock: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };
  let dialogMock: {
    open: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    storeMock = {
      items: signal([]),
      questionCount: signal(0),
      answerCount: signal(0),
      isLoading: signal(false),
      isRefreshing: signal(false),
      hasError: signal(false),
      errorMessage: signal<string | null>(null),
      toggleQuestion: vi.fn(),
      collapseAll: vi.fn(),
      reload: vi.fn().mockResolvedValue(undefined),
      refresh: vi.fn().mockResolvedValue(undefined),
      createQuestion: vi.fn().mockResolvedValue({ id: 'question-2' }),
      updateQuestion: vi.fn().mockResolvedValue({ id: 'question-1' }),
      deleteQuestion: vi.fn().mockResolvedValue(undefined),
      createAnswer: vi.fn().mockResolvedValue({ id: 'answer-2', questionId: 'question-1' }),
      updateAnswer: vi.fn().mockResolvedValue({ id: 'answer-1', questionId: 'question-1' }),
      deleteAnswer: vi.fn().mockResolvedValue({ id: 'answer-1', questionId: 'question-1' })
    };
    toastMock = {
      success: vi.fn(),
      error: vi.fn(),
      info: vi.fn()
    };
    dialogMock = {
      open: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [QuestContentEditorSectionComponent],
      providers: [
        { provide: QuestContentEditorStore, useValue: storeMock },
        { provide: MatDialog, useValue: dialogMock },
        { provide: QaToastService, useValue: toastMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(QuestContentEditorSectionComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('quest', { id: 'quest-1' } as never);
    fixture.componentRef.setInput('isPageSubmitting', false);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('derives create-action label and next order from current question state', () => {
    storeMock.items.set([
      {
        question: { id: 'question-1', order: 2 },
        isExpanded: false,
        answers: []
      },
      {
        question: { id: 'question-2', order: 5 },
        isExpanded: false,
        answers: []
      }
    ]);
    storeMock.questionCount.set(2);

    const api = component as unknown as {
      createQuestionActionLabel(): string;
      nextQuestionOrder(): number;
      isQuestionCreatePanelOpen: ReturnType<typeof signal<boolean>>;
    };

    expect(api.createQuestionActionLabel()).toBe('Создать вопрос');
    expect(api.nextQuestionOrder()).toBe(6);

    api.isQuestionCreatePanelOpen.set(true);

    expect(api.createQuestionActionLabel()).toBe('Скрыть форму вопроса');
  });

  it('reloads the content store on demand and toggles the question-create panel with seeded defaults', async () => {
    storeMock.items.set([
      {
        question: { id: 'question-1', order: 2 },
        isExpanded: false,
        answers: []
      },
      {
        question: { id: 'question-2', order: 4 },
        isExpanded: false,
        answers: []
      }
    ]);

    const api = component as unknown as {
      isQuestionCreatePanelOpen: ReturnType<typeof signal<boolean>>;
      questionCreateForm: {
        getRawValue(): { text: string; order: number };
      };
      reload(): void;
      toggleQuestionCreatePanel(): void;
    };

    api.reload();
    expect(storeMock.reload).toHaveBeenCalledTimes(1);

    api.toggleQuestionCreatePanel();
    await fixture.whenStable();

    expect(api.isQuestionCreatePanelOpen()).toBe(true);
    expect(api.questionCreateForm.getRawValue()).toEqual({
      text: '',
      order: 5
    });

    api.toggleQuestionCreatePanel();

    expect(api.isQuestionCreatePanelOpen()).toBe(false);
    expect(api.questionCreateForm.getRawValue()).toEqual({
      text: '',
      order: 1
    });
  });

  it('cleans editor state when collapsing an expanded question', () => {
    storeMock.items.set([
      {
        question: { id: 'question-1', order: 1 },
        isExpanded: true,
        answers: [{ id: 'answer-1' }]
      }
    ]);

    const api = component as unknown as {
      editingQuestionId: ReturnType<typeof signal<string | null>>;
      answerCreateQuestionId: ReturnType<typeof signal<string | null>>;
      editingAnswerId: ReturnType<typeof signal<string | null>>;
      toggleQuestion(questionId: string): void;
      cancelQuestionEdit(): void;
      closeAnswerCreatePanel(): void;
      cancelAnswerEdit(): void;
    };
    const cancelQuestionEditSpy = vi.spyOn(api, 'cancelQuestionEdit');
    const closeAnswerCreatePanelSpy = vi.spyOn(api, 'closeAnswerCreatePanel');
    const cancelAnswerEditSpy = vi.spyOn(api, 'cancelAnswerEdit');

    api.editingQuestionId.set('question-1');
    api.answerCreateQuestionId.set('question-1');
    api.editingAnswerId.set('answer-1');

    api.toggleQuestion('question-1');

    expect(cancelQuestionEditSpy).toHaveBeenCalledTimes(1);
    expect(closeAnswerCreatePanelSpy).toHaveBeenCalledTimes(1);
    expect(cancelAnswerEditSpy).toHaveBeenCalledTimes(1);
    expect(storeMock.toggleQuestion).toHaveBeenCalledWith('question-1');
  });

  it('reports expanded questions and collapses all editor state together', () => {
    storeMock.items.set([
      {
        question: { id: 'question-1', order: 1 },
        isExpanded: true,
        answers: [{ id: 'answer-1' }]
      }
    ]);

    const api = component as unknown as {
      editingQuestionId: ReturnType<typeof signal<string | null>>;
      answerCreateQuestionId: ReturnType<typeof signal<string | null>>;
      editingAnswerId: ReturnType<typeof signal<string | null>>;
      hasExpandedQuestions(): boolean;
      collapseAllQuestions(): void;
    };

    api.editingQuestionId.set('question-1');
    api.answerCreateQuestionId.set('question-1');
    api.editingAnswerId.set('answer-1');

    expect(api.hasExpandedQuestions()).toBe(true);

    api.collapseAllQuestions();

    expect(api.editingQuestionId()).toBeNull();
    expect(api.answerCreateQuestionId()).toBeNull();
    expect(api.editingAnswerId()).toBeNull();
    expect(storeMock.collapseAll).toHaveBeenCalledTimes(1);
  });

  it('submits trimmed question-create payload and refreshes expanded content', async () => {
    const api = component as unknown as {
      isQuestionCreatePanelOpen: ReturnType<typeof signal<boolean>>;
      questionCreateForm: {
        setValue(value: { text: string; order: number }): void;
      };
      submitQuestionCreate(): Promise<void>;
    };

    api.isQuestionCreatePanelOpen.set(true);
    api.questionCreateForm.setValue({
      text: '  Новый вопрос  ',
      order: 3
    });

    await api.submitQuestionCreate();

    expect(storeMock.createQuestion).toHaveBeenCalledWith({
      questId: 'quest-1',
      text: 'Новый вопрос',
      order: 3
    });
    expect(storeMock.refresh).toHaveBeenCalledWith({
      expandQuestionId: 'question-2'
    });
    expect(toastMock.success).toHaveBeenCalledWith('Вопрос добавлен.');
  });

  it('starts question editing, seeds the update form and toggles the same editor off on repeat', () => {
    const question = {
      id: 'question-1',
      text: 'Редактируемый вопрос',
      order: 4
    };
    const api = component as unknown as {
      isQuestionCreatePanelOpen: ReturnType<typeof signal<boolean>>;
      answerCreateQuestionId: ReturnType<typeof signal<string | null>>;
      editingAnswerId: ReturnType<typeof signal<string | null>>;
      editingQuestionId: ReturnType<typeof signal<string | null>>;
      questionUpdateForm: {
        value: { text: string; order: number };
      };
      startQuestionEdit(question: { id: string; text: string; order: number }): void;
    };

    api.isQuestionCreatePanelOpen.set(true);
    api.answerCreateQuestionId.set('question-1');
    api.editingAnswerId.set('answer-1');

    api.startQuestionEdit(question);

    expect(api.isQuestionCreatePanelOpen()).toBe(false);
    expect(api.answerCreateQuestionId()).toBeNull();
    expect(api.editingAnswerId()).toBeNull();
    expect(api.editingQuestionId()).toBe('question-1');
    expect(api.questionUpdateForm.value).toEqual({
      text: 'Редактируемый вопрос',
      order: 4
    });

    api.startQuestionEdit(question);

    expect(api.editingQuestionId()).toBeNull();
  });

  it('opens and closes the answer-create panel while cleaning conflicting editor state', () => {
    const api = component as unknown as {
      isQuestionCreatePanelOpen: ReturnType<typeof signal<boolean>>;
      editingQuestionId: ReturnType<typeof signal<string | null>>;
      editingAnswerId: ReturnType<typeof signal<string | null>>;
      answerCreateQuestionId: ReturnType<typeof signal<string | null>>;
      toggleAnswerCreatePanel(questionId: string): void;
    };

    api.isQuestionCreatePanelOpen.set(true);
    api.editingQuestionId.set('question-1');
    api.editingAnswerId.set('answer-1');

    api.toggleAnswerCreatePanel('question-1');

    expect(api.isQuestionCreatePanelOpen()).toBe(false);
    expect(api.editingQuestionId()).toBeNull();
    expect(api.editingAnswerId()).toBeNull();
    expect(api.answerCreateQuestionId()).toBe('question-1');

    api.toggleAnswerCreatePanel('question-1');

    expect(api.answerCreateQuestionId()).toBeNull();
  });

  it('keeps the create panel closed while editor actions are blocked', () => {
    const api = component as unknown as {
      isQuestionCreatePanelOpen: ReturnType<typeof signal<boolean>>;
      toggleQuestionCreatePanel(): void;
    };

    storeMock.isLoading.set(true);

    api.toggleQuestionCreatePanel();

    expect(api.isQuestionCreatePanelOpen()).toBe(false);
  });

  it('submits trimmed question updates and refreshes the expanded question content', async () => {
    const api = component as unknown as {
      editingQuestionId: ReturnType<typeof signal<string | null>>;
      questionUpdateForm: {
        setValue(value: { text: string; order: number }): void;
      };
      submitQuestionUpdate(questionId: string): Promise<void>;
    };

    api.editingQuestionId.set('question-1');
    api.questionUpdateForm.setValue({
      text: '  Обновлённый вопрос  ',
      order: 6
    });

    await api.submitQuestionUpdate('question-1');

    expect(storeMock.updateQuestion).toHaveBeenCalledWith({
      id: 'question-1',
      text: 'Обновлённый вопрос',
      order: 6
    });
    expect(storeMock.refresh).toHaveBeenCalledWith({
      expandQuestionId: 'question-1'
    });
    expect(toastMock.success).toHaveBeenCalledWith('Вопрос сохранён.');
  });

  it('emits questMissing when question creation returns a not-found graphql error', async () => {
    storeMock.createQuestion.mockRejectedValue({
      graphQLErrors: [{ extensions: { code: 'NOT_FOUND' } }]
    });

    const api = component as unknown as {
      questMissing: { emit: () => void };
      isQuestionCreatePanelOpen: ReturnType<typeof signal<boolean>>;
      questionCreateForm: {
        setValue(value: { text: string; order: number }): void;
      };
      submitQuestionCreate(): Promise<void>;
    };
    const questMissingSpy = vi.spyOn(api.questMissing, 'emit');

    api.isQuestionCreatePanelOpen.set(true);
    api.questionCreateForm.setValue({
      text: 'Потерянный вопрос',
      order: 1
    });

    await api.submitQuestionCreate();

    expect(questMissingSpy).toHaveBeenCalledTimes(1);
    expect(toastMock.success).not.toHaveBeenCalled();
  });

  it('shows an info toast when refresh fails after successful question creation', async () => {
    storeMock.refresh.mockRejectedValue(new Error('refresh failed'));

    const api = component as unknown as {
      isQuestionCreatePanelOpen: ReturnType<typeof signal<boolean>>;
      questionCreateForm: {
        setValue(value: { text: string; order: number }): void;
      };
      submitQuestionCreate(): Promise<void>;
    };

    api.isQuestionCreatePanelOpen.set(true);
    api.questionCreateForm.setValue({
      text: 'Вопрос с медленным рефрешем',
      order: 4
    });

    await api.submitQuestionCreate();

    expect(toastMock.info).toHaveBeenCalledWith('refresh failed');
    expect(toastMock.success).toHaveBeenCalledWith('Вопрос добавлен.');
  });

  it('maps generic question-create failures to the inline submit error state', async () => {
    storeMock.createQuestion.mockRejectedValue({
      graphQLErrors: [{ message: 'Не получилось сохранить новый вопрос.' }]
    });

    const api = component as unknown as {
      isQuestionCreatePanelOpen: ReturnType<typeof signal<boolean>>;
      questionCreateForm: {
        setValue(value: { text: string; order: number }): void;
      };
      questionSubmitErrorMessage: ReturnType<typeof signal<string | null>>;
      submitQuestionCreate(): Promise<void>;
    };

    api.isQuestionCreatePanelOpen.set(true);
    api.questionCreateForm.setValue({
      text: 'Новый вопрос с ошибкой',
      order: 2
    });

    await api.submitQuestionCreate();

    expect(api.questionSubmitErrorMessage()).toBe(
      'Не получилось сохранить новый вопрос.'
    );
    expect(toastMock.success).not.toHaveBeenCalledWith('Вопрос добавлен.');
  });

  it('submits trimmed answer-create payload and refreshes the owning question', async () => {
    const api = component as unknown as {
      answerCreateQuestionId: ReturnType<typeof signal<string | null>>;
      answerCreateForm: {
        setValue(value: { text: string; isCorrect: boolean }): void;
      };
      submitAnswerCreate(questionId: string): Promise<void>;
    };

    api.answerCreateQuestionId.set('question-1');
    api.answerCreateForm.setValue({
      text: '  Новый ответ  ',
      isCorrect: true
    });

    await api.submitAnswerCreate('question-1');

    expect(storeMock.createAnswer).toHaveBeenCalledWith({
      questionId: 'question-1',
      text: 'Новый ответ',
      isCorrect: true
    });
    expect(storeMock.refresh).toHaveBeenCalledWith({
      expandQuestionId: 'question-1'
    });
    expect(toastMock.success).toHaveBeenCalledWith('Ответ добавлен.');
  });

  it('emits questMissing when answer creation returns a not-found graphql error', async () => {
    storeMock.createAnswer.mockRejectedValue({
      graphQLErrors: [{ extensions: { code: 'NOT_FOUND' } }]
    });

    const api = component as unknown as {
      questMissing: { emit: () => void };
      answerCreateQuestionId: ReturnType<typeof signal<string | null>>;
      answerCreateForm: {
        setValue(value: { text: string; isCorrect: boolean }): void;
      };
      submitAnswerCreate(questionId: string): Promise<void>;
    };
    const questMissingSpy = vi.spyOn(api.questMissing, 'emit');

    api.answerCreateQuestionId.set('question-1');
    api.answerCreateForm.setValue({
      text: 'Потерянный ответ',
      isCorrect: false
    });

    await api.submitAnswerCreate('question-1');

    expect(questMissingSpy).toHaveBeenCalledTimes(1);
    expect(toastMock.success).not.toHaveBeenCalledWith('Ответ добавлен.');
  });

  it('maps answer update failures to the inline submit error state', async () => {
    storeMock.updateAnswer.mockRejectedValue({
      graphQLErrors: [{ message: 'Ответ конфликтует с другим изменением.' }]
    });

    const api = component as unknown as {
      editingAnswerId: ReturnType<typeof signal<string | null>>;
      answerUpdateForm: {
        setValue(value: { text: string; isCorrect: boolean }): void;
      };
      answerUpdateSubmitErrorMessage: ReturnType<typeof signal<string | null>>;
      submitAnswerUpdate(answerId: string): Promise<void>;
    };

    api.editingAnswerId.set('answer-1');
    api.answerUpdateForm.setValue({
      text: 'Новый текст ответа',
      isCorrect: true
    });

    await api.submitAnswerUpdate('answer-1');

    expect(api.answerUpdateSubmitErrorMessage()).toBe(
      'Ответ конфликтует с другим изменением.'
    );
    expect(toastMock.success).not.toHaveBeenCalledWith('Ответ сохранён.');
  });

  it('starts answer editing, seeds the update form, toggles the same answer editor off, and saves a trimmed answer update', async () => {
    const answer = {
      id: 'answer-1',
      questionId: 'question-1',
      text: 'Редактируемый ответ',
      isCorrect: false
    };
    const api = component as unknown as {
      isQuestionCreatePanelOpen: ReturnType<typeof signal<boolean>>;
      answerCreateQuestionId: ReturnType<typeof signal<string | null>>;
      editingQuestionId: ReturnType<typeof signal<string | null>>;
      editingAnswerId: ReturnType<typeof signal<string | null>>;
      answerUpdateForm: {
        value: { text: string; isCorrect: boolean };
        setValue(value: { text: string; isCorrect: boolean }): void;
      };
      startAnswerEdit(answer: {
        id: string;
        questionId: string;
        text: string;
        isCorrect: boolean;
      }): void;
      submitAnswerUpdate(answerId: string): Promise<void>;
    };

    api.isQuestionCreatePanelOpen.set(true);
    api.answerCreateQuestionId.set('question-1');
    api.editingQuestionId.set('question-1');

    api.startAnswerEdit(answer);

    expect(api.isQuestionCreatePanelOpen()).toBe(false);
    expect(api.answerCreateQuestionId()).toBeNull();
    expect(api.editingQuestionId()).toBeNull();
    expect(api.editingAnswerId()).toBe('answer-1');
    expect(api.answerUpdateForm.value).toEqual({
      text: 'Редактируемый ответ',
      isCorrect: false
    });

    api.startAnswerEdit(answer);
    expect(api.editingAnswerId()).toBeNull();

    api.editingAnswerId.set('answer-1');
    api.answerUpdateForm.setValue({
      text: '  Обновлённый ответ  ',
      isCorrect: true
    });

    await api.submitAnswerUpdate('answer-1');

    expect(storeMock.updateAnswer).toHaveBeenCalledWith({
      id: 'answer-1',
      text: 'Обновлённый ответ',
      isCorrect: true
    });
    expect(storeMock.refresh).toHaveBeenCalledWith({
      expandQuestionId: 'question-1'
    });
    expect(toastMock.success).toHaveBeenCalledWith('Ответ сохранён.');
  });

  it('emits questMissing when answer update returns a not-found graphql error', async () => {
    storeMock.updateAnswer.mockRejectedValue({
      graphQLErrors: [{ extensions: { code: 'NOT_FOUND' } }]
    });

    const api = component as unknown as {
      questMissing: { emit: () => void };
      editingAnswerId: ReturnType<typeof signal<string | null>>;
      answerUpdateForm: {
        setValue(value: { text: string; isCorrect: boolean }): void;
      };
      submitAnswerUpdate(answerId: string): Promise<void>;
    };
    const questMissingSpy = vi.spyOn(api.questMissing, 'emit');

    api.editingAnswerId.set('answer-1');
    api.answerUpdateForm.setValue({
      text: 'Потерянный ответ',
      isCorrect: false
    });

    await api.submitAnswerUpdate('answer-1');

    expect(questMissingSpy).toHaveBeenCalledTimes(1);
    expect(toastMock.success).not.toHaveBeenCalledWith('Ответ сохранён.');
  });

  it('deletes a correct answer, refreshes the question content and shows the specific success copy', async () => {
    const item = {
      question: { id: 'question-1', order: 1, text: 'Question 1' },
      isExpanded: true,
      answers: [{ id: 'answer-1', isCorrect: true }],
      answerCount: 1,
      correctAnswerCount: 1
    };
    const answer = {
      id: 'answer-1',
      text: 'Правильный ответ',
      isCorrect: true
    };

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true)
    });

    const api = component as unknown as {
      editingAnswerId: ReturnType<typeof signal<string | null>>;
      confirmAnswerDelete(
        item: {
          question: { id: string; order: number; text: string };
          answers: Array<{ id: string; isCorrect: boolean }>;
        },
        answer: { id: string; text: string; isCorrect: boolean }
      ): Promise<void>;
    };

    api.editingAnswerId.set('answer-1');

    await api.confirmAnswerDelete(item, answer);

    expect(storeMock.deleteAnswer).toHaveBeenCalledWith('answer-1');
    expect(api.editingAnswerId()).toBeNull();
    expect(storeMock.refresh).toHaveBeenCalledWith({
      expandQuestionId: 'question-1'
    });
    expect(toastMock.success).toHaveBeenCalledWith(
      'Ответ удалён. Количество правильных ответов обновлено.'
    );
  });

  it('stops question deletion when the dialog is cancelled', async () => {
    const item = {
      question: { id: 'question-1', order: 1, text: 'Question 1' },
      isExpanded: true,
      answers: [{ id: 'answer-1', isCorrect: false }],
      answerCount: 1,
      correctAnswerCount: 0
    };

    storeMock.items.set([item]);
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false)
    });

    const api = component as unknown as {
      confirmQuestionDelete(item: {
        question: { id: string; order: number; text: string };
        answers: Array<{ id: string; isCorrect: boolean }>;
        answerCount: number;
        correctAnswerCount: number;
      }): Promise<void>;
    };

    await api.confirmQuestionDelete(item);

    expect(storeMock.deleteQuestion).not.toHaveBeenCalled();
    expect(toastMock.success).not.toHaveBeenCalled();
  });

  it('deletes a question, clears nested editor state, and shows the cascading delete success copy', async () => {
    const item = {
      question: { id: 'question-1', order: 1, text: 'Question 1' },
      isExpanded: true,
      answers: [{ id: 'answer-1', isCorrect: true }],
      answerCount: 1,
      correctAnswerCount: 1
    };

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true)
    });

    const api = component as unknown as {
      editingQuestionId: ReturnType<typeof signal<string | null>>;
      answerCreateQuestionId: ReturnType<typeof signal<string | null>>;
      editingAnswerId: ReturnType<typeof signal<string | null>>;
      confirmQuestionDelete(item: {
        question: { id: string; order: number; text: string };
        answers: Array<{ id: string; isCorrect: boolean }>;
        answerCount: number;
        correctAnswerCount: number;
      }): Promise<void>;
    };

    api.editingQuestionId.set('question-1');
    api.answerCreateQuestionId.set('question-1');
    api.editingAnswerId.set('answer-1');

    await api.confirmQuestionDelete(item);

    expect(storeMock.deleteQuestion).toHaveBeenCalledWith('question-1');
    expect(api.editingQuestionId()).toBeNull();
    expect(api.answerCreateQuestionId()).toBeNull();
    expect(api.editingAnswerId()).toBeNull();
    expect(storeMock.refresh).toHaveBeenCalledTimes(1);
    expect(toastMock.success).toHaveBeenCalledWith(
      'Вопрос удалён. Также удалено ответов: 1.'
    );
  });

  it('maps question-delete failures to the error toast', async () => {
    const item = {
      question: { id: 'question-1', order: 1, text: 'Question 1' },
      isExpanded: true,
      answers: [],
      answerCount: 0,
      correctAnswerCount: 0
    };

    storeMock.deleteQuestion.mockRejectedValue({
      graphQLErrors: [{ message: 'Вопрос уже удалён другим пользователем.' }]
    });
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true)
    });

    const api = component as unknown as {
      confirmQuestionDelete(item: {
        question: { id: string; order: number; text: string };
        answers: Array<{ id: string; isCorrect: boolean }>;
        answerCount: number;
        correctAnswerCount: number;
      }): Promise<void>;
    };

    await api.confirmQuestionDelete(item);

    expect(toastMock.error).toHaveBeenCalledWith(
      'Вопрос уже удалён другим пользователем.'
    );
  });

  it('stops answer deletion when the dialog is cancelled and maps generic failures to the error toast', async () => {
    const item = {
      question: { id: 'question-1', order: 1, text: 'Question 1' },
      isExpanded: true,
      answers: [{ id: 'answer-1', isCorrect: false }],
      answerCount: 1,
      correctAnswerCount: 0
    };
    const answer = {
      id: 'answer-1',
      text: 'Обычный ответ',
      isCorrect: false
    };

    dialogMock.open.mockReturnValueOnce({
      afterClosed: () => of(false)
    });

    const api = component as unknown as {
      confirmAnswerDelete(
        item: {
          question: { id: string; order: number; text: string };
          answers: Array<{ id: string; isCorrect: boolean }>;
        },
        answer: { id: string; text: string; isCorrect: boolean }
      ): Promise<void>;
    };

    await api.confirmAnswerDelete(item, answer);

    expect(storeMock.deleteAnswer).not.toHaveBeenCalled();

    storeMock.deleteAnswer.mockRejectedValueOnce({
      graphQLErrors: [{ message: 'Не получилось удалить ответ прямо сейчас.' }]
    });
    dialogMock.open.mockReturnValueOnce({
      afterClosed: () => of(true)
    });

    await api.confirmAnswerDelete(item, answer);

    expect(toastMock.error).toHaveBeenCalledWith(
      'Не получилось удалить ответ прямо сейчас.'
    );
  });

  it('shows an info toast when content refresh fails after a successful question mutation', async () => {
    storeMock.refresh.mockRejectedValue({
      graphQLErrors: [{ message: 'Список вопросов пока не обновился.' }]
    });

    const api = component as unknown as {
      isQuestionCreatePanelOpen: ReturnType<typeof signal<boolean>>;
      questionCreateForm: {
        setValue(value: { text: string; order: number }): void;
      };
      submitQuestionCreate(): Promise<void>;
    };

    api.isQuestionCreatePanelOpen.set(true);
    api.questionCreateForm.setValue({
      text: 'Новый вопрос после конфликта синхронизации',
      order: 2
    });

    await api.submitQuestionCreate();

    expect(storeMock.createQuestion).toHaveBeenCalledTimes(1);
    expect(toastMock.info).toHaveBeenCalledWith(
      'Список вопросов пока не обновился.'
    );
    expect(toastMock.success).toHaveBeenCalledWith('Вопрос добавлен.');
  });

  it('keeps nested editor cleanup untouched when toggling a collapsed or unknown question', () => {
    storeMock.items.set([
      {
        question: { id: 'question-1', order: 1 },
        isExpanded: false,
        answers: [{ id: 'answer-1' }]
      }
    ]);

    const api = component as unknown as {
      editingQuestionId: ReturnType<typeof signal<string | null>>;
      answerCreateQuestionId: ReturnType<typeof signal<string | null>>;
      editingAnswerId: ReturnType<typeof signal<string | null>>;
      toggleQuestion(questionId: string): void;
      cancelQuestionEdit(): void;
      closeAnswerCreatePanel(): void;
      cancelAnswerEdit(): void;
    };
    const cancelQuestionEditSpy = vi.spyOn(api, 'cancelQuestionEdit');
    const closeAnswerCreatePanelSpy = vi.spyOn(api, 'closeAnswerCreatePanel');
    const cancelAnswerEditSpy = vi.spyOn(api, 'cancelAnswerEdit');

    api.editingQuestionId.set('question-1');
    api.answerCreateQuestionId.set('question-1');
    api.editingAnswerId.set('answer-1');

    api.toggleQuestion('question-1');
    api.toggleQuestion('question-missing');

    expect(cancelQuestionEditSpy).not.toHaveBeenCalled();
    expect(closeAnswerCreatePanelSpy).not.toHaveBeenCalled();
    expect(cancelAnswerEditSpy).not.toHaveBeenCalled();
    expect(storeMock.toggleQuestion).toHaveBeenNthCalledWith(1, 'question-1');
    expect(storeMock.toggleQuestion).toHaveBeenNthCalledWith(
      2,
      'question-missing'
    );
  });

  it('emits questMissing when deleting a question or answer returns a not-found GraphQL error', async () => {
    const item = {
      question: { id: 'question-1', order: 1, text: 'Question 1' },
      isExpanded: true,
      answers: [{ id: 'answer-1', isCorrect: false }],
      answerCount: 1,
      correctAnswerCount: 0
    };
    const answer = {
      id: 'answer-1',
      text: 'Обычный ответ',
      isCorrect: false
    };

    storeMock.deleteQuestion.mockRejectedValueOnce({
      graphQLErrors: [{ extensions: { code: 'NOT_FOUND' } }]
    });
    storeMock.deleteAnswer.mockRejectedValueOnce({
      graphQLErrors: [{ extensions: { code: 'NOT_FOUND' } }]
    });
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true)
    });

    const api = component as unknown as {
      questMissing: { emit: () => void };
      confirmQuestionDelete(item: {
        question: { id: string; order: number; text: string };
        answers: Array<{ id: string; isCorrect: boolean }>;
        answerCount: number;
        correctAnswerCount: number;
      }): Promise<void>;
      confirmAnswerDelete(
        item: {
          question: { id: string; order: number; text: string };
          answers: Array<{ id: string; isCorrect: boolean }>;
        },
        answer: { id: string; text: string; isCorrect: boolean }
      ): Promise<void>;
    };
    const questMissingSpy = vi.spyOn(api.questMissing, 'emit');

    await api.confirmQuestionDelete(item);
    await api.confirmAnswerDelete(item, answer);

    expect(questMissingSpy).toHaveBeenCalledTimes(2);
    expect(toastMock.error).not.toHaveBeenCalled();
  });
});
