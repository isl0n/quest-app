import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { Observable, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { QaToastService } from '@quest-app/web-ui';

import { QuestImport } from './quest-import';

interface QuestImportIssueViewModel {
  code: string;
  message: string;
  path: string;
}

interface QuestImportPreviewQuestionViewModel {
  text: string;
  answersCount: number;
  correctAnswersCount: number;
}

interface QuestImportPreviewQuestViewModel {
  title: string;
  description: string;
  questionsCount: number;
  answersCount: number;
  correctAnswersCount: number;
  questions: QuestImportPreviewQuestionViewModel[];
}

interface QuestImportPreviewViewModel {
  valid: boolean;
  questsCount: number;
  questionsCount: number;
  answersCount: number;
  errors: QuestImportIssueViewModel[];
  warnings: QuestImportIssueViewModel[];
  preview: QuestImportPreviewQuestViewModel[];
}

interface QuestImportComponentApi {
  selectedFile(): File | null;
  actionErrorMessage(): string | null;
  fileContent(): string;
  preview(): QuestImportPreviewViewModel | null;
  previewedContent(): string | null;
  previewErrors(): QuestImportIssueViewModel[];
  previewWarnings(): QuestImportIssueViewModel[];
  previewQuests(): QuestImportPreviewQuestViewModel[];
  selectedFileSizeLabel(): string | null;
  isReadingFile(): boolean;
  isPreviewSubmitting(): boolean;
  isImportSubmitting(): boolean;
  isDropZoneActive(): boolean;
  canImport(): boolean;
  canPreview(): boolean;
  openFilePicker(fileInput: HTMLInputElement): void;
  onDropZoneKeydown(event: KeyboardEvent, fileInput: HTMLInputElement): void;
  onDropZoneDragEnter(event: DragEvent): void;
  onDropZoneDragOver(event: DragEvent): void;
  onDropZoneDragLeave(event: DragEvent): void;
  onDropZoneDrop(event: DragEvent): Promise<void>;
  clearSelectedFile(fileInput: HTMLInputElement): void;
  loadSelectedFile(file: File): Promise<void>;
  previewImport(): Promise<void>;
  importQuests(): Promise<void>;
  formatIssueMessage(issue: QuestImportIssueViewModel): string;
  formatIssuePath(path: string): string;
  getPreviewStatusTone(preview: QuestImportPreviewViewModel): 'success' | 'warning' | 'error';
  getPreviewStatusIcon(preview: QuestImportPreviewViewModel): string;
  getPreviewStatusTitle(preview: QuestImportPreviewViewModel): string;
  getPreviewStatusText(preview: QuestImportPreviewViewModel): string;
  trackIssue(index: number, issue: QuestImportIssueViewModel): string;
  trackQuestPreview(index: number, quest: QuestImportPreviewQuestViewModel): string;
  trackQuestionPreview(index: number, question: QuestImportPreviewQuestionViewModel): string;
}

describe('QuestImport', () => {
  let apolloMock: {
    mutate: ReturnType<typeof vi.fn>;
  };
  let toastMock: { success: ReturnType<typeof vi.fn> };
  let router: Router;
  let navigateSpy: ReturnType<typeof vi.spyOn>;
  const importFileContent =
    '{"version":1,"quests":[{"title":"Импортированный квест"}]}';

  const validPreview: QuestImportPreviewViewModel = {
    valid: true,
    questsCount: 1,
    questionsCount: 2,
    answersCount: 4,
    errors: [],
    warnings: [],
    preview: [
      {
        title: 'Импортированный квест',
        description: 'Описание из файла',
        questionsCount: 2,
        answersCount: 4,
        correctAnswersCount: 2,
        questions: [
          {
            text: 'Первый вопрос',
            answersCount: 2,
            correctAnswersCount: 1
          }
        ]
      }
    ]
  };

  beforeEach(async () => {
    apolloMock = {
      mutate: vi.fn()
    };
    toastMock = {
      success: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [QuestImport],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: apolloMock },
        { provide: QaToastService, useValue: toastMock }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const createJsonFile = (content = importFileContent): File => {
    const file = new File([content], 'quests.json', {
      type: 'application/json'
    });

    Object.defineProperty(file, 'text', {
      value: vi.fn().mockResolvedValue(content)
    });

    return file;
  };

  const createLargeJsonFile = (): File => {
    const file = new File(['x'], 'quests.json', {
      type: 'application/json',
    });

    Object.defineProperty(file, 'size', {
      value: 1024 * 1024 + 1,
    });

    return file;
  };

  it('rejects unsupported files before preview starts', async () => {
    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;

    await component.loadSelectedFile(
      new File(['plain text'], 'quests.txt', { type: 'text/plain' })
    );

    expect(component.fileContent()).toBe('');
    expect(component.preview()).toBeNull();
    expect(component.actionErrorMessage()).toBe(
      'Поддерживаются только файлы JSON (.json).'
    );
    expect(apolloMock.mutate).not.toHaveBeenCalled();
  });

  it('rejects files that exceed the size limit before preview starts', async () => {
    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;

    await component.loadSelectedFile(createLargeJsonFile());

    expect(component.fileContent()).toBe('');
    expect(component.preview()).toBeNull();
    expect(component.actionErrorMessage()).toContain('Файл слишком большой.');
    expect(component.actionErrorMessage()).toContain('50 квестов');
  });

  it('surfaces an empty-file warning after reading a supported JSON file', async () => {
    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;

    await component.loadSelectedFile(createJsonFile('   '));

    expect(component.fileContent()).toBe('   ');
    expect(component.actionErrorMessage()).toBe(
      'Выбранный файл пустой. Подготовьте данные и попробуйте ещё раз.',
    );
    expect(component.canImport()).toBe(false);
  });

  it('stores successful preview results and unlocks import for the same content', async () => {
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          questImportPreview: validPreview
        }
      })
    );

    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;
    const file = createJsonFile();

    await component.loadSelectedFile(file);
    await component.previewImport();

    expect(apolloMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: {
            content: importFileContent
          }
        }
      })
    );
    expect(component.preview()).toEqual(validPreview);
    expect(component.previewedContent()).toBe(component.fileContent());
    expect(component.canImport()).toBe(true);
    expect(toastMock.success).toHaveBeenCalledWith(
      'Проверка завершена: 1 квест(ов), 2 вопрос(ов), 4 ответ(ов).'
    );
  });

  it('surfaces preview transport failures as a page-level action error', async () => {
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          questImportPreview: null,
        },
      }),
    );

    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;

    await component.loadSelectedFile(createJsonFile());
    await component.previewImport();

    expect(component.preview()).toBeNull();
    expect(component.previewedContent()).toBeNull();
    expect(component.actionErrorMessage()).toBe(
      'Не удалось получить результат проверки файла.',
    );
  });

  it('imports a single quest and navigates to its edit page', async () => {
    apolloMock.mutate
      .mockReturnValueOnce(
        of({
          data: {
            questImportPreview: validPreview
          }
        })
      )
      .mockReturnValueOnce(
        of({
          data: {
            questImport: {
              importedCount: 1,
              quests: [
                {
                  id: 'quest-imported',
                  title: 'Импортированный квест'
                }
              ]
            }
          }
        })
      );

    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;
    const file = createJsonFile();

    await component.loadSelectedFile(file);
    await component.previewImport();
    await component.importQuests();

    expect(toastMock.success).toHaveBeenCalledWith(
      'Квест «Импортированный квест» добавлен как черновик.'
    );
    expect(navigateSpy).toHaveBeenCalledWith([
      '/quests',
      'quest-imported',
      'edit'
    ]);
  });

  it('imports multiple quests and navigates back to the quests list', async () => {
    apolloMock.mutate
      .mockReturnValueOnce(
        of({
          data: {
            questImportPreview: validPreview,
          },
        }),
      )
      .mockReturnValueOnce(
        of({
          data: {
            questImport: {
              importedCount: 2,
              quests: [
                { id: 'quest-1', title: 'Квест 1' },
                { id: 'quest-2', title: 'Квест 2' },
              ],
            },
          },
        }),
      );

    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;
    const file = createJsonFile();

    await component.loadSelectedFile(file);
    await component.previewImport();

    await component.importQuests();

    expect(toastMock.success).toHaveBeenCalledWith(
      'Добавлено 2 квест(ов). Все сохранены как черновики.',
    );
    expect(navigateSpy).toHaveBeenCalledWith(['/quests']);
  });

  it('formats preview issue copy and status metadata for warning/error states', () => {
    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;
    const errorPreview: QuestImportPreviewViewModel = {
      ...validPreview,
      valid: false,
      errors: [
        {
          code: 'QUEST_TITLE_ALREADY_EXISTS',
          message: 'raw',
          path: '$.quests[0].title',
        },
      ],
    };
    const warningPreview: QuestImportPreviewViewModel = {
      ...validPreview,
      valid: false,
      questsCount: 0,
      preview: [],
    };

    expect(
      component.formatIssueMessage(errorPreview.errors[0] as QuestImportIssueViewModel),
    ).toBe('Квест с таким названием уже существует в системе.');
    expect(component.formatIssuePath('$.quests[0].title')).toBe(
      'Путь: quests[0].title',
    );
    expect(component.formatIssuePath('$')).toBe('Начало файла');
    expect(component.getPreviewStatusTone(errorPreview)).toBe('error');
    expect(component.getPreviewStatusIcon(errorPreview)).toBe('error');
    expect(component.getPreviewStatusTitle(errorPreview)).toBe('Пока есть ошибки');
    expect(component.getPreviewStatusText(errorPreview)).toContain(
      'Исправьте ошибки ниже',
    );
    expect(component.getPreviewStatusTone(warningPreview)).toBe('warning');
    expect(component.getPreviewStatusIcon(warningPreview)).toBe('info');
    expect(component.getPreviewStatusTitle(warningPreview)).toBe(
      'В файле пока нет квестов',
    );
  });

  it('covers success status copy, preview collections and tracking helpers', async () => {
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          questImportPreview: validPreview,
        },
      }),
    );

    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;

    await component.loadSelectedFile(createJsonFile());
    await component.previewImport();

    const previewQuest = validPreview.preview[0];
    const previewQuestion = previewQuest?.questions[0];

    expect(component.previewErrors()).toEqual([]);
    expect(component.previewWarnings()).toEqual([]);
    expect(component.previewQuests()).toEqual(validPreview.preview);
    expect(component.selectedFileSizeLabel()).toMatch(/Б|КБ|МБ/);
    expect(component.getPreviewStatusTone(validPreview)).toBe('success');
    expect(component.getPreviewStatusIcon(validPreview)).toBe('check_circle');
    expect(component.getPreviewStatusTitle(validPreview)).toBe(
      'Файл готов к импорту',
    );
    expect(component.getPreviewStatusText(validPreview)).toContain(
      'Можно запускать импорт',
    );
    expect(
      component.formatIssueMessage({
        code: 'UNKNOWN_CODE',
        message: 'raw fallback',
        path: '$',
      }),
    ).toBe('raw fallback');
    expect(component.trackIssue(2, validPreview.errors[0] ?? {
      code: 'EMPTY_QUEST_TITLE',
      message: 'msg',
      path: '$.quests[0].title',
    })).toBe('EMPTY_QUEST_TITLE:$.quests[0].title:2');
    expect(previewQuest).toBeDefined();
    expect(component.trackQuestPreview(1, previewQuest as QuestImportPreviewQuestViewModel)).toBe(
      'Импортированный квест:1',
    );
    expect(previewQuestion).toBeDefined();
    expect(component.trackQuestionPreview(
      0,
      previewQuestion as QuestImportPreviewQuestionViewModel,
    )).toBe('Первый вопрос:0');
  });

  it('covers file-picker and drop-zone branches, including clear/reset behavior', async () => {
    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;
    const input = {
      value: 'old-value',
      click: vi.fn(),
    } as unknown as HTMLInputElement;
    const file = createJsonFile();
    const preventDefault = vi.fn();
    const dragEnterEvent = {
      dataTransfer: { types: ['Files'] },
      preventDefault,
    } as unknown as DragEvent;
    const dragOverEvent = {
      dataTransfer: { types: ['Files'], dropEffect: 'move' },
      preventDefault,
    } as unknown as DragEvent;
    const dragLeaveEvent = {
      dataTransfer: { types: ['Files'] },
      preventDefault,
    } as unknown as DragEvent;
    const dropEvent = {
      dataTransfer: {
        types: ['Files'],
        files: {
          item: vi.fn().mockReturnValue(file),
        },
      },
      preventDefault,
    } as unknown as DragEvent;

    component.openFilePicker(input);
    component.onDropZoneKeydown(
      { key: 'Enter', preventDefault } as unknown as KeyboardEvent,
      input,
    );
    component.onDropZoneKeydown(
      { key: 'Escape', preventDefault } as unknown as KeyboardEvent,
      input,
    );
    component.onDropZoneDragEnter(dragEnterEvent);
    component.onDropZoneDragOver(dragOverEvent);
    component.onDropZoneDragLeave(dragLeaveEvent);
    await component.onDropZoneDrop(dropEvent);

    expect(input.click).toHaveBeenCalledTimes(2);
    expect(preventDefault).toHaveBeenCalled();
    expect(component.selectedFile()).toBe(file);
    expect(component.fileContent()).toBe(importFileContent);
    expect(component.isDropZoneActive()).toBe(false);
    expect(dragOverEvent.dataTransfer?.dropEffect).toBe('copy');

    component.clearSelectedFile(input);

    expect(input.value).toBe('');
    expect(component.selectedFile()).toBeNull();
    expect(component.fileContent()).toBe('');
    expect(component.preview()).toBeNull();
  });

  it('does not start preview or import when the component is not ready', async () => {
    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;

    await component.previewImport();
    await component.importQuests();

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(component.canPreview()).toBe(false);
    expect(component.canImport()).toBe(false);
  });

  it('maps null import payload into a page-level error', async () => {
    apolloMock.mutate
      .mockReturnValueOnce(
        of({
          data: {
            questImportPreview: validPreview,
          },
        }),
      )
      .mockReturnValueOnce(
        of({
          data: {
            questImport: null,
          },
        }),
      );

    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;

    await component.loadSelectedFile(createJsonFile());
    await component.previewImport();
    await component.importQuests();

    expect(component.actionErrorMessage()).toBe(
      'Не удалось получить результат импорта.',
    );
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('ignores file selection and drag-drop activation when no file payload is present', async () => {
    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;
    const plainDragEvent = {
      dataTransfer: { types: ['text/plain'] },
      preventDefault: vi.fn(),
    } as unknown as DragEvent;

    await component.onDropZoneDrop(plainDragEvent);

    expect(component.isDropZoneActive()).toBe(false);
    expect(component.selectedFile()).toBeNull();
    expect(component.fileContent()).toBe('');
    expect(plainDragEvent.preventDefault).not.toHaveBeenCalled();
  });

  it('covers space-key activation and ignores unrelated drop-zone keys', () => {
    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;
    const fileInput = {
      value: '',
      click: vi.fn(),
    } as unknown as HTMLInputElement;
    const preventDefault = vi.fn();

    component.onDropZoneKeydown(
      { key: ' ', preventDefault } as unknown as KeyboardEvent,
      fileInput,
    );
    component.onDropZoneKeydown(
      { key: 'Tab', preventDefault } as unknown as KeyboardEvent,
      fileInput,
    );

    expect(fileInput.click).toHaveBeenCalledTimes(1);
    expect(preventDefault).toHaveBeenCalledTimes(1);
  });

  it('surfaces file-read failures and resets the selected file back to idle', async () => {
    const file = new File(['broken'], 'quests.json', {
      type: 'application/json',
    });

    Object.defineProperty(file, 'text', {
      value: vi.fn().mockRejectedValue(new Error('cannot read file')),
    });

    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;

    await component.loadSelectedFile(file);

    expect(component.selectedFile()).toBeNull();
    expect(component.fileContent()).toBe('');
    expect(component.actionErrorMessage()).toBe(
      'Не удалось прочитать файл. Попробуйте выбрать его снова.',
    );
    expect(component.isReadingFile()).toBe(false);
  });

  it('ignores repeated preview requests while preview transport is still pending', async () => {
    let finishPreview: (() => void) | undefined;

    apolloMock.mutate.mockReturnValue(
      new Observable((subscriber) => {
        finishPreview = () => {
          subscriber.next({
            data: {
              questImportPreview: validPreview,
            },
          });
          subscriber.complete();
        };
      }),
    );

    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;

    await component.loadSelectedFile(createJsonFile());

    const firstPreview = component.previewImport();

    expect(component.isPreviewSubmitting()).toBe(true);

    await component.previewImport();

    expect(apolloMock.mutate).toHaveBeenCalledTimes(1);

    finishPreview?.();
    await firstPreview;

    expect(component.preview()).toEqual(validPreview);
    expect(component.isPreviewSubmitting()).toBe(false);
  });

  it('ignores import when preview no longer matches the currently selected file content', async () => {
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          questImportPreview: validPreview,
        },
      }),
    );

    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;

    await component.loadSelectedFile(createJsonFile());
    await component.previewImport();
    await component.loadSelectedFile(createJsonFile('{"version":2,"quests":[]}'));

    await component.importQuests();

    expect(apolloMock.mutate).toHaveBeenCalledTimes(1);
    expect(component.canImport()).toBe(false);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('surfaces import transport failures as a page-level action error', async () => {
    apolloMock.mutate
      .mockReturnValueOnce(
        of({
          data: {
            questImportPreview: validPreview,
          },
        }),
      )
      .mockReturnValueOnce(
        throwError(() => new Error('Импорт временно недоступен')),
      );

    const fixture = TestBed.createComponent(QuestImport);
    const component =
      fixture.componentInstance as unknown as QuestImportComponentApi;

    await component.loadSelectedFile(createJsonFile());
    await component.previewImport();
    await component.importQuests();

    expect(component.actionErrorMessage()).toBe('Импорт временно недоступен');
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
