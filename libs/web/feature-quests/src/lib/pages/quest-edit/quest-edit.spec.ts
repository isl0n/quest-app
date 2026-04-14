import {
  Component,
  EventEmitter,
  Input,
  Output,
  WritableSignal,
  signal
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  ParamMap,
  provideRouter,
  Router
} from '@angular/router';
import { FormControl, FormGroup } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { BehaviorSubject, ReplaySubject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { QaToastService } from '@quest-app/web-ui';

import { QuestContentEditorStore } from '../../data-access/quest-content-editor.store';
import { QuestContentEditorSectionComponent } from '../../ui/quest-content-editor-section/quest-content-editor-section';
import { QuestEdit } from './quest-edit';

@Component({
  selector: 'qa-quest-content-editor-section',
  standalone: true,
  template: ''
})
class QuestContentEditorSectionStubComponent {
  @Input() quest: unknown;
  @Input() isPageSubmitting = false;
  @Output() readonly questMissing = new EventEmitter<void>();
}

interface MockQuestContentItem {
  question: {
    id: string;
    order: number;
    text: string;
  };
  answers: readonly unknown[];
  answerCount: number;
  correctAnswerCount: number;
  isExpanded: boolean;
}

interface QuestEditComponentApi {
  form: FormGroup<{
    title: FormControl<string>;
    description: FormControl<string>;
    isDraft: FormControl<boolean>;
  }>;
  titleControl: FormControl<string>;
  descriptionControl: FormControl<string>;
  isDraftControl: FormControl<boolean>;
  isNotFound(): boolean;
  loadErrorMessage(): string | null;
  submitErrorMessage(): string | null;
  reload(): void;
  handleContentQuestMissing(): void;
  getTitleErrorMessage(): string | null;
  getDescriptionErrorMessage(): string | null;
  submit(): Promise<void>;
}

describe('QuestEdit', () => {
  let apolloMock: {
    query: ReturnType<typeof vi.fn>;
    mutate: ReturnType<typeof vi.fn>;
  };
  let toastMock: { success: ReturnType<typeof vi.fn> };
  let routeParamMap$: BehaviorSubject<ParamMap>;
  let contentStoreMock: {
    setQuestId: ReturnType<typeof vi.fn>;
    load: ReturnType<typeof vi.fn>;
    reload: ReturnType<typeof vi.fn>;
    reset: ReturnType<typeof vi.fn>;
    isReady: WritableSignal<boolean>;
    hasError: WritableSignal<boolean>;
    items: WritableSignal<MockQuestContentItem[]>;
  };
  let router: Router;
  let navigateSpy: ReturnType<typeof vi.spyOn>;

  const buildQuest = (overrides?: Partial<Record<string, unknown>>) => ({
    id: 'quest-1',
    title: 'Исходный квест',
    description: 'Исходное описание',
    isDraft: true,
    createdAt: '2026-03-29T10:15:00.000Z',
    author: {
      userName: 'admin',
      email: 'admin@example.com'
    },
    ...overrides
  });

  beforeEach(async () => {
    routeParamMap$ = new BehaviorSubject(convertToParamMap({ id: 'quest-1' }));
    apolloMock = {
      query: vi.fn().mockReturnValue(
        of({
          data: {
            quest: buildQuest()
          }
        })
      ),
      mutate: vi.fn()
    };
    toastMock = {
      success: vi.fn()
    };
    contentStoreMock = {
      setQuestId: vi.fn(),
      load: vi.fn().mockResolvedValue(undefined),
      reload: vi.fn().mockResolvedValue(undefined),
      reset: vi.fn(),
      isReady: signal(true),
      hasError: signal(false),
      items: signal([])
    };

    await TestBed.configureTestingModule({
      imports: [QuestEdit],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: apolloMock },
        { provide: QaToastService, useValue: toastMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: routeParamMap$.value },
            paramMap: routeParamMap$.asObservable()
          }
        }
      ]
    })
      .overrideComponent(QuestEdit, {
        remove: {
          imports: [QuestContentEditorSectionComponent],
          providers: [QuestContentEditorStore]
        },
        add: {
          imports: [QuestContentEditorSectionStubComponent],
          providers: [
            { provide: QuestContentEditorStore, useValue: contentStoreMock }
          ]
        }
      })
      .compileComponents();

    router = TestBed.inject(Router);
    navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads the quest, pre-fills the form, and shows readiness warnings for empty content', async () => {
    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;
    const pageText = fixture.nativeElement.textContent as string;

    expect(contentStoreMock.setQuestId).toHaveBeenCalledWith('quest-1');
    expect(contentStoreMock.load).toHaveBeenCalledTimes(1);
    expect(component.form.getRawValue()).toEqual({
      title: 'Исходный квест',
      description: 'Исходное описание',
      isDraft: true
    });
    expect(pageText).toContain('Перед публикацией нужно доработать содержимое');
    expect(pageText).toContain('В квесте пока нет ни одного вопроса.');
  });

  it('shows pending readiness copy while content checks are loading and degrades to the error copy when checks fail', async () => {
    contentStoreMock.isReady.set(false);

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent as string).toContain(
      'Проверяем содержимое перед публикацией'
    );
    expect(fixture.nativeElement.textContent as string).toContain(
      'Как только загрузятся вопросы и ответы, здесь появятся предупреждения'
    );

    contentStoreMock.hasError.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent as string).toContain(
      'Проверки публикации недоступны'
    );
    expect(fixture.nativeElement.textContent as string).toContain(
      'Секция вопросов и ответов сейчас не загрузилась'
    );
  });

  it('shows ready publication copy when the quest content passes the basic checks', async () => {
    contentStoreMock.items.set([
      {
        question: {
          id: 'question-1',
          order: 1,
          text: 'Первый вопрос'
        },
        answers: [{ id: 'answer-1' }],
        answerCount: 1,
        correctAnswerCount: 1,
        isExpanded: false
      }
    ]);

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const pageText = fixture.nativeElement.textContent as string;

    expect(pageText).toContain('Базовые проверки содержания пройдены');
    expect(pageText).toContain('Сейчас у квеста есть вопросы');
    expect(pageText).toContain('Черновик');
  });

  it('shows published warning copy when a published quest still has content issues', async () => {
    contentStoreMock.items.set([
      {
        question: {
          id: 'question-1',
          order: 1,
          text: 'Проблемный вопрос'
        },
        answers: [{ id: 'answer-1' }],
        answerCount: 1,
        correctAnswerCount: 0,
        isExpanded: false
      }
    ]);

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();
    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;

    component.isDraftControl.setValue(false);
    fixture.detectChanges();

    const pageText = fixture.nativeElement.textContent as string;

    expect(pageText).toContain('У опубликованного квеста есть замечания по содержимому');
    expect(pageText).toContain('Квест уже доступен для прохождения');
    expect(pageText).toContain('Опубликован');
    expect(pageText).toContain('После сохранения квест будет опубликован');
  });

  it('lists both missing-answer and missing-correct-answer readiness issues', async () => {
    contentStoreMock.items.set([
      {
        question: {
          id: 'question-1',
          order: 1,
          text: 'Вопрос без ответов'
        },
        answers: [],
        answerCount: 0,
        correctAnswerCount: 0,
        isExpanded: false
      },
      {
        question: {
          id: 'question-2',
          order: 2,
          text: 'Вопрос без правильного ответа'
        },
        answers: [{ id: 'answer-1' }],
        answerCount: 1,
        correctAnswerCount: 0,
        isExpanded: false
      }
    ]);

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const pageText = fixture.nativeElement.textContent as string;

    expect(pageText).toContain('Вопрос #1 пока без ответов.');
    expect(pageText).toContain('Проверьте вопрос «Вопрос без ответов»');
    expect(pageText).toContain('У вопроса #2 нет правильных ответов.');
    expect(pageText).toContain(
      'Проверьте вопрос «Вопрос без правильного ответа»'
    );
  });

  it('submits trimmed values and shows the publish success message', async () => {
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          questUpdate: {
            id: 'quest-1',
            title: 'Опубликованный квест',
            isDraft: false
          }
        }
      })
    );
    contentStoreMock.items.set([
      {
        question: {
          id: 'question-1',
          order: 1,
          text: 'Первый вопрос'
        },
        answers: [],
        answerCount: 2,
        correctAnswerCount: 1,
        isExpanded: false
      }
    ]);

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;

    component.titleControl.setValue('  Опубликованный квест  ');
    component.descriptionControl.setValue('  Актуализированное описание  ');
    component.isDraftControl.setValue(false);

    await component.submit();

    expect(apolloMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          id: 'quest-1',
          input: {
            title: 'Опубликованный квест',
            description: 'Актуализированное описание',
            isDraft: false
          }
        }
      })
    );
    expect(toastMock.success).toHaveBeenCalledWith(
      'Квест «Опубликованный квест» опубликован и доступен пользователям.'
    );
    expect(navigateSpy).toHaveBeenCalledWith(['/quests', 'quest-1']);
  });

  it('maps duplicate title errors to the title control on save', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => ({
        message: 'Quest title already exists',
        code: 'CONFLICT'
      }))
    );

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;

    component.titleControl.setValue('  Конфликтующее название  ');
    component.descriptionControl.setValue('  Обновлённое описание  ');

    await component.submit();

    expect(component.titleControl.getError('api')).toBe(
      'Квест с таким названием уже существует.'
    );
    expect(component.submitErrorMessage()).toBeNull();
    expect(toastMock.success).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('clears duplicate title API errors after the title changes again', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => ({
        message: 'Quest title already exists',
        code: 'CONFLICT'
      }))
    );

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;

    component.titleControl.setValue('Конфликтующее название');
    component.descriptionControl.setValue('Описание');

    await component.submit();

    expect(component.titleControl.getError('api')).toBeTruthy();

    component.titleControl.setValue('Новое название');

    expect(component.titleControl.getError('api')).toBeNull();
    expect(component.submitErrorMessage()).toBeNull();
  });

  it('marks the page as not found when the quest query returns a not-found GraphQL error', async () => {
    apolloMock.query.mockReturnValue(
      throwError(() => ({
        code: 'NOT_FOUND',
        message: 'Quest not found',
      })),
    );

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;

    expect(component.isNotFound()).toBe(true);
    expect(component.loadErrorMessage()).toBeNull();
  });

  it('maps generic save failures to the page-level submit error message', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => ({
        message: 'Network down',
      })),
    );

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;

    component.titleControl.setValue('Обновлённый квест');
    component.descriptionControl.setValue('Описание');

    await component.submit();

    expect(component.submitErrorMessage()).toBe('Network down');
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('uses the explicit fallback when the quest payload is missing on load and can recover through reload', async () => {
    apolloMock.query.mockReset();
    apolloMock.query
      .mockReturnValueOnce(
        of({
          data: {
            quest: null
          }
        })
      )
      .mockReturnValueOnce(
        of({
          data: {
            quest: buildQuest({
              title: 'Восстановленный квест',
              description: 'Снова доступен'
            })
          }
        })
      );

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;

    expect(component.loadErrorMessage()).toBe(
      'Не удалось получить данные квеста.'
    );
    expect(component.getTitleErrorMessage()).toBeNull();
    expect(component.getDescriptionErrorMessage()).toBeNull();

    component.reload();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(contentStoreMock.reload).toHaveBeenCalledTimes(1);
    expect(component.loadErrorMessage()).toBeNull();
    expect(component.form.getRawValue()).toEqual({
      title: 'Восстановленный квест',
      description: 'Снова доступен',
      isDraft: true
    });
  });

  it('submits the draft save branch and shows the generic success copy when publication status does not change', async () => {
    apolloMock.query.mockReset();
    apolloMock.query.mockReturnValue(
      of({
        data: {
          quest: buildQuest({
            id: 'quest-2',
            title: 'Опубликованный квест',
            description: 'Боевая версия',
            isDraft: false
          })
        }
      })
    );
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          questUpdate: {
            id: 'quest-2',
            title: 'Опубликованный квест',
            isDraft: false
          }
        }
      })
    );

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;

    component.titleControl.setValue('  Опубликованный квест  ');
    component.descriptionControl.setValue('  Боевая версия  ');
    component.isDraftControl.setValue(false);

    await component.submit();

    expect(toastMock.success).toHaveBeenCalledWith(
      'Изменения в квесте «Опубликованный квест» сохранены.'
    );
    expect(navigateSpy).toHaveBeenCalledWith(['/quests', 'quest-2']);
  });

  it('shows the draft-save success copy and maps an empty update payload to the page-level error', async () => {
    apolloMock.query.mockReset();
    apolloMock.query.mockReturnValue(
      of({
        data: {
          quest: buildQuest({
            id: 'quest-3',
            title: 'Публикация назад',
            isDraft: false
          })
        }
      })
    );
    apolloMock.mutate
      .mockReturnValueOnce(
        of({
          data: {
            questUpdate: {
              id: 'quest-3',
              title: 'Публикация назад',
              isDraft: true
            }
          }
        })
      )
      .mockReturnValueOnce(
        of({
          data: {
            questUpdate: null
          }
        })
      );

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;

    component.titleControl.setValue('Публикация назад');
    component.descriptionControl.setValue('Описание');
    component.isDraftControl.setValue(true);

    await component.submit();

    expect(toastMock.success).toHaveBeenCalledWith(
      'Квест «Публикация назад» сохранён как черновик.'
    );

    navigateSpy.mockClear();
    toastMock.success.mockClear();

    await component.submit();

    expect(component.submitErrorMessage()).toBe(
      'Не удалось получить обновлённые данные квеста.'
    );
    expect(navigateSpy).not.toHaveBeenCalled();
    expect(toastMock.success).not.toHaveBeenCalled();
  });

  it('blocks submit when the trimmed title or description is empty and maps inline API errors', async () => {
    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;

    component.titleControl.setValue('   ');
    component.descriptionControl.setValue('Описание');

    await component.submit();

    expect(component.titleControl.getError('api')).toBe('Укажи название квеста.');
    expect(apolloMock.mutate).not.toHaveBeenCalled();

    component.titleControl.setValue('Название');
    component.descriptionControl.setValue('   ');

    await component.submit();

    expect(component.descriptionControl.getError('api')).toBe(
      'Укажи описание квеста.'
    );
    expect(apolloMock.mutate).not.toHaveBeenCalled();
  });

  it('ignores stale route-load responses after the quest id changes', async () => {
    const firstQuest$ = new ReplaySubject<{
      data: { quest: ReturnType<typeof buildQuest> };
    }>(1);
    const secondQuest$ = new ReplaySubject<{
      data: { quest: ReturnType<typeof buildQuest> };
    }>(1);

    apolloMock.query.mockReset();
    apolloMock.query
      .mockReturnValueOnce(firstQuest$.asObservable())
      .mockReturnValueOnce(secondQuest$.asObservable());

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    routeParamMap$.next(convertToParamMap({ id: 'quest-2' }));
    firstQuest$.next({
      data: {
        quest: buildQuest({ id: 'quest-1', title: 'Старый квест' })
      }
    });
    secondQuest$.next({
      data: {
        quest: buildQuest({ id: 'quest-2', title: 'Новый квест' })
      }
    });
    await fixture.whenStable();
    fixture.detectChanges();

    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;

    expect(contentStoreMock.setQuestId).toHaveBeenLastCalledWith('quest-2');
    expect(component.form.getRawValue()).toEqual({
      title: 'Новый квест',
      description: 'Исходное описание',
      isDraft: true
    });
  });

  it('treats an empty route id as a local not-found state without querying the api', async () => {
    routeParamMap$.next(convertToParamMap({ id: '' }));

    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;

    expect(apolloMock.query).not.toHaveBeenCalled();
    expect(contentStoreMock.load).not.toHaveBeenCalled();
    expect(component.isNotFound()).toBe(true);
    expect(component.form.getRawValue()).toEqual({
      title: '',
      description: '',
      isDraft: true
    });
  });

  it('resets editor state when embedded content reports that the quest is missing', async () => {
    const fixture = TestBed.createComponent(QuestEdit);

    fixture.detectChanges();
    await fixture.whenStable();

    const component =
      fixture.componentInstance as unknown as QuestEditComponentApi;

    component.handleContentQuestMissing();

    expect(contentStoreMock.reset).toHaveBeenCalledTimes(1);
    expect(component.isNotFound()).toBe(true);
    expect(component.form.getRawValue()).toEqual({
      title: '',
      description: '',
      isDraft: true,
    });
  });
});
