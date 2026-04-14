import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  ParamMap,
  provideRouter
} from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vitest';

import { QuestPlayStore } from '../../data-access/quest-play.store';
import { QuestPlay } from './quest-play';

interface QuestPlayComponentApi {
  getSelectedAnswersCount(questionId: string): number;
  getSelectedSingleAnswerId(questionId: string): string | null;
  reload(): void;
  submitAnswers(): void;
  confirmCurrentQuestion(): void;
  selectSingleAnswer(questionId: string, answerId: string | null): void;
  toggleMultiAnswer(questionId: string, answerId: string): void;
  clearQuestionAnswers(questionId: string): void;
}

describe('QuestPlay', () => {
  let routeParamMap$: BehaviorSubject<ParamMap>;
  let storeMock: {
    isLoading: WritableSignal<boolean>;
    isNotFound: WritableSignal<boolean>;
    isAlreadyCompleted: WritableSignal<boolean>;
    hasError: WritableSignal<boolean>;
    isSubmitting: WritableSignal<boolean>;
    hasSubmissionResult: WritableSignal<boolean>;
    isReviewStep: WritableSignal<boolean>;
    isComplete: WritableSignal<boolean>;
    canSubmit: WritableSignal<boolean>;
    canConfirmCurrentQuestion: WritableSignal<boolean>;
    totalQuestions: WritableSignal<number>;
    confirmedQuestionsCount: WritableSignal<number>;
    currentQuestionNumber: WritableSignal<number | null>;
    questId: WritableSignal<string | null>;
    existingResultId: WritableSignal<string | null>;
    result: WritableSignal<unknown | null>;
    submitErrorMessage: WritableSignal<string | null>;
    hasSubmitError: WritableSignal<boolean>;
    isDraftAdminPreview: WritableSignal<boolean>;
    errorMessage: WritableSignal<string | null>;
    quest: WritableSignal<{
      id: string;
      title: string;
      description: string;
      questions: Array<{ id: string }>;
    } | null>;
    visibleQuestions: WritableSignal<
      Array<{
        id: string;
        order: number;
        text: string;
        multiCorrect: boolean;
        answers: Array<{ id: string; text: string }>;
      }>
    >;
    load: ReturnType<typeof vi.fn>;
    reload: ReturnType<typeof vi.fn>;
    reset: ReturnType<typeof vi.fn>;
    submit: ReturnType<typeof vi.fn>;
    confirmCurrentQuestion: ReturnType<typeof vi.fn>;
    getAnswerIds: ReturnType<typeof vi.fn>;
    selectSingleAnswer: ReturnType<typeof vi.fn>;
    toggleMultiAnswer: ReturnType<typeof vi.fn>;
    clearQuestionAnswers: ReturnType<typeof vi.fn>;
    isQuestionConfirmed: ReturnType<typeof vi.fn>;
    isQuestionActive: ReturnType<typeof vi.fn>;
    getSelectedAnswerTexts: ReturnType<typeof vi.fn>;
    getQuestionAnswers: ReturnType<typeof vi.fn>;
    isAnswerSelected: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    routeParamMap$ = new BehaviorSubject(convertToParamMap({ id: 'quest-1' }));
    storeMock = {
      isLoading: signal(false),
      isNotFound: signal(false),
      isAlreadyCompleted: signal(false),
      hasError: signal(false),
      isSubmitting: signal(false),
      hasSubmissionResult: signal(false),
      isReviewStep: signal(false),
      isComplete: signal(false),
      canSubmit: signal(false),
      canConfirmCurrentQuestion: signal(true),
      totalQuestions: signal(1),
      confirmedQuestionsCount: signal(0),
      currentQuestionNumber: signal(1),
      questId: signal('quest-1'),
      existingResultId: signal(null),
      result: signal(null),
      submitErrorMessage: signal(null),
      hasSubmitError: signal(false),
      isDraftAdminPreview: signal(false),
      errorMessage: signal(null),
      quest: signal({
        id: 'quest-1',
        title: 'Квест',
        description: 'Описание',
        questions: [{ id: 'question-1' }]
      }),
      visibleQuestions: signal([
        {
          id: 'question-1',
          order: 1,
          text: 'Первый вопрос',
          multiCorrect: false,
          answers: [{ id: 'answer-1', text: 'Ответ' }]
        }
      ]),
      load: vi.fn().mockResolvedValue(undefined),
      reload: vi.fn().mockResolvedValue(undefined),
      reset: vi.fn(),
      submit: vi.fn().mockResolvedValue(undefined),
      confirmCurrentQuestion: vi.fn(),
      getAnswerIds: vi.fn().mockReturnValue(['answer-1']),
      selectSingleAnswer: vi.fn(),
      toggleMultiAnswer: vi.fn(),
      clearQuestionAnswers: vi.fn(),
      isQuestionConfirmed: vi.fn().mockReturnValue(false),
      isQuestionActive: vi.fn().mockReturnValue(true),
      getSelectedAnswerTexts: vi.fn().mockReturnValue(['Ответ']),
      getQuestionAnswers: vi.fn().mockReturnValue([
        { id: 'answer-1', text: 'Ответ' }
      ]),
      isAnswerSelected: vi.fn().mockReturnValue(true)
    };

    await TestBed.configureTestingModule({
      imports: [QuestPlay],
      providers: [
        provideRouter([]),
        { provide: QuestPlayStore, useValue: storeMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: routeParamMap$.value },
            paramMap: routeParamMap$.asObservable()
          }
        }
      ]
    }).compileComponents();
  });

  it('loads the quest for pass on route init', () => {
    const fixture = TestBed.createComponent(QuestPlay);

    fixture.detectChanges();

    expect(storeMock.load).toHaveBeenCalledWith('quest-1');
  });

  it('proxies answer selection and confirmation actions to the store', () => {
    const fixture = TestBed.createComponent(QuestPlay);
    const component = fixture.componentInstance as unknown as QuestPlayComponentApi;

    component.selectSingleAnswer('question-1', 'answer-1');
    component.toggleMultiAnswer('question-1', 'answer-2');
    component.clearQuestionAnswers('question-1');
    component.confirmCurrentQuestion();
    component.submitAnswers();
    component.reload();

    expect(storeMock.selectSingleAnswer).toHaveBeenCalledWith(
      'question-1',
      'answer-1'
    );
    expect(storeMock.toggleMultiAnswer).toHaveBeenCalledWith(
      'question-1',
      'answer-2'
    );
    expect(storeMock.clearQuestionAnswers).toHaveBeenCalledWith('question-1');
    expect(storeMock.confirmCurrentQuestion).toHaveBeenCalledTimes(1);
    expect(storeMock.submit).toHaveBeenCalledTimes(1);
    expect(storeMock.reload).toHaveBeenCalledTimes(1);
  });

  it('derives selected answer helpers from the store answer ids', () => {
    const fixture = TestBed.createComponent(QuestPlay);
    const component = fixture.componentInstance as unknown as QuestPlayComponentApi;

    expect(component.getSelectedAnswersCount('question-1')).toBe(1);
    expect(component.getSelectedSingleAnswerId('question-1')).toBe('answer-1');
    expect(storeMock.getAnswerIds).toHaveBeenCalledWith('question-1');
  });

  it('resets the store when the route id becomes empty', async () => {
    const fixture = TestBed.createComponent(QuestPlay);

    fixture.detectChanges();
    routeParamMap$.next(convertToParamMap({}));
    await fixture.whenStable();

    expect(storeMock.reset).toHaveBeenCalledTimes(1);
  });

  it('returns empty selection helpers when the current question has no chosen answers', () => {
    storeMock.getAnswerIds.mockReturnValue([]);
    const fixture = TestBed.createComponent(QuestPlay);
    const component = fixture.componentInstance as unknown as QuestPlayComponentApi;

    expect(component.getSelectedAnswersCount('question-1')).toBe(0);
    expect(component.getSelectedSingleAnswerId('question-1')).toBeNull();
  });
});
