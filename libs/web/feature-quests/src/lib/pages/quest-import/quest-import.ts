import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';

import {
  QuestImportDocument,
  QuestImportPreviewDocument,
} from '@quest-app/web-data-access-gql';
import {
  QaCardComponent,
  QaPageHeaderComponent,
  QaToastService,
} from '@quest-app/web-ui';

import { toGraphQlErrorMessage } from '../../util/apollo-error.utils';

type QuestImportIssueViewModel = {
  code: string;
  message: string;
  path: string;
};

type QuestImportPreviewQuestionViewModel = {
  text: string;
  answersCount: number;
  correctAnswersCount: number;
};

type QuestImportPreviewQuestViewModel = {
  title: string;
  description: string;
  questionsCount: number;
  answersCount: number;
  correctAnswersCount: number;
  questions: QuestImportPreviewQuestionViewModel[];
};

type QuestImportPreviewViewModel = {
  valid: boolean;
  questsCount: number;
  questionsCount: number;
  answersCount: number;
  errors: QuestImportIssueViewModel[];
  warnings: QuestImportIssueViewModel[];
  preview: QuestImportPreviewQuestViewModel[];
};

type QuestImportResultViewModel = {
  importedCount: number;
  quests: Array<{
    id: string;
    title: string;
  }>;
};

const QUEST_IMPORT_MAX_CONTENT_BYTES = 1024 * 1024;
const QUEST_IMPORT_MAX_QUESTS_PER_FILE = 50;
const QUEST_IMPORT_MAX_CONTENT_SIZE_LABEL = formatFileSize(
  QUEST_IMPORT_MAX_CONTENT_BYTES,
);

@Component({
  selector: 'qa-quest-import',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    QaCardComponent,
    QaPageHeaderComponent,
  ],
  templateUrl: './quest-import.html',
  styleUrl: './quest-import.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestImport {
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  private readonly toast = inject(QaToastService);

  private dropZoneDragDepth = 0;

  protected readonly maxFileSizeLabel = QUEST_IMPORT_MAX_CONTENT_SIZE_LABEL;
  protected readonly maxQuestsPerFile = QUEST_IMPORT_MAX_QUESTS_PER_FILE;

  protected readonly selectedFile = signal<File | null>(null);
  protected readonly fileContent = signal('');
  protected readonly preview = signal<QuestImportPreviewViewModel | null>(null);
  protected readonly previewedContent = signal<string | null>(null);
  protected readonly actionErrorMessage = signal<string | null>(null);
  protected readonly isReadingFile = signal(false);
  protected readonly isPreviewSubmitting = signal(false);
  protected readonly isImportSubmitting = signal(false);
  protected readonly isDropZoneActive = signal(false);

  protected readonly isBusy = computed(
    () =>
      this.isReadingFile() ||
      this.isPreviewSubmitting() ||
      this.isImportSubmitting(),
  );

  protected readonly canPreview = computed(
    () => !this.isBusy() && this.fileContent().trim().length > 0,
  );

  protected readonly canImport = computed(() => {
    const preview = this.preview();

    return (
      !this.isBusy() &&
      this.previewedContent() === this.fileContent() &&
      preview !== null &&
      preview.valid &&
      preview.questsCount > 0
    );
  });

  protected readonly previewErrors = computed(
    () => this.preview()?.errors ?? [],
  );

  protected readonly previewWarnings = computed(
    () => this.preview()?.warnings ?? [],
  );

  protected readonly previewQuests = computed(
    () => this.preview()?.preview ?? [],
  );

  protected readonly selectedFileSizeLabel = computed(() => {
    const file = this.selectedFile();

    return file ? formatFileSize(file.size) : null;
  });

  protected openFilePicker(fileInput: HTMLInputElement): void {
    if (this.isBusy()) {
      return;
    }

    fileInput.value = '';
    fileInput.click();
  }

  protected async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.item(0);

    if (!file) {
      return;
    }

    await this.loadSelectedFile(file);
  }

  protected onDropZoneKeydown(
    event: KeyboardEvent,
    fileInput: HTMLInputElement,
  ): void {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }

    event.preventDefault();
    this.openFilePicker(fileInput);
  }

  protected onDropZoneDragEnter(event: DragEvent): void {
    if (!this.hasDraggedFiles(event)) {
      return;
    }

    event.preventDefault();

    if (this.isBusy()) {
      return;
    }

    this.dropZoneDragDepth += 1;
    this.isDropZoneActive.set(true);
  }

  protected onDropZoneDragOver(event: DragEvent): void {
    if (!this.hasDraggedFiles(event)) {
      return;
    }

    event.preventDefault();

    if (this.isBusy()) {
      return;
    }

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'copy';
    }

    this.isDropZoneActive.set(true);
  }

  protected onDropZoneDragLeave(event: DragEvent): void {
    if (!this.hasDraggedFiles(event)) {
      return;
    }

    event.preventDefault();

    if (this.isBusy()) {
      this.resetDropZoneState();
      return;
    }

    this.dropZoneDragDepth = Math.max(0, this.dropZoneDragDepth - 1);

    if (this.dropZoneDragDepth === 0) {
      this.isDropZoneActive.set(false);
    }
  }

  protected async onDropZoneDrop(event: DragEvent): Promise<void> {
    if (!this.hasDraggedFiles(event)) {
      return;
    }

    event.preventDefault();

    const file = event.dataTransfer?.files?.item(0);

    this.resetDropZoneState();

    if (!file || this.isBusy()) {
      return;
    }

    await this.loadSelectedFile(file);
  }

  protected clearSelectedFile(fileInput: HTMLInputElement): void {
    fileInput.value = '';
    this.selectedFile.set(null);
    this.fileContent.set('');
    this.preview.set(null);
    this.previewedContent.set(null);
    this.actionErrorMessage.set(null);
    this.resetDropZoneState();
  }

  protected async previewImport(): Promise<void> {
    if (!this.canPreview()) {
      return;
    }

    const content = this.fileContent();

    this.actionErrorMessage.set(null);
    this.preview.set(null);
    this.previewedContent.set(null);
    this.isPreviewSubmitting.set(true);

    try {
      const result = await firstValueFrom(
        this.apollo.mutate({
          mutation: QuestImportPreviewDocument,
          variables: {
            input: {
              content,
            },
          },
        }),
      );

      const preview = result.data?.questImportPreview as
        | QuestImportPreviewViewModel
        | undefined;

      if (!preview) {
        throw new Error('Не удалось получить результат проверки файла.');
      }

      this.preview.set(preview);
      this.previewedContent.set(content);

      if (preview.valid && preview.questsCount > 0) {
        this.toast.success(
          `Проверка завершена: ${preview.questsCount} квест(ов), ${preview.questionsCount} вопрос(ов), ${preview.answersCount} ответ(ов).`,
        );
      }
    } catch (error) {
      this.actionErrorMessage.set(
        toGraphQlErrorMessage(
          error,
          'Не удалось проверить файл. Попробуйте ещё раз.',
        ),
      );
    } finally {
      this.isPreviewSubmitting.set(false);
    }
  }

  protected async importQuests(): Promise<void> {
    if (!this.canImport()) {
      return;
    }

    const content = this.fileContent();

    this.actionErrorMessage.set(null);
    this.isImportSubmitting.set(true);

    try {
      const result = await firstValueFrom(
        this.apollo.mutate({
          mutation: QuestImportDocument,
          variables: {
            input: {
              content,
            },
          },
        }),
      );

      const payload = result.data?.questImport as
        | QuestImportResultViewModel
        | undefined;

      if (!payload) {
        throw new Error('Не удалось получить результат импорта.');
      }

      if (payload.quests.length === 1) {
        const [quest] = payload.quests;
        this.toast.success(`Квест «${quest.title}» добавлен как черновик.`);
        await this.router.navigate(['/quests', quest.id, 'edit']);
        return;
      }

      this.toast.success(
        `Добавлено ${payload.importedCount} квест(ов). Все сохранены как черновики.`,
      );
      await this.router.navigate(['/quests']);
    } catch (error) {
      this.actionErrorMessage.set(
        toGraphQlErrorMessage(
          error,
          'Не удалось импортировать квесты. Проверьте файл ещё раз и повторите попытку.',
        ),
      );
    } finally {
      this.isImportSubmitting.set(false);
    }
  }

  protected formatIssueMessage(issue: QuestImportIssueViewModel): string {
    return ISSUE_MESSAGE_BY_CODE[issue.code] ?? issue.message;
  }

  protected formatIssuePath(path: string): string {
    if (!path || path === '$') {
      return 'Начало файла';
    }

    return `Путь: ${path.replace(/^\$\.?/, '')}`;
  }

  protected getPreviewStatusTone(preview: QuestImportPreviewViewModel):
    | 'success'
    | 'warning'
    | 'error' {
    if (preview.errors.length > 0) {
      return 'error';
    }

    return preview.questsCount === 0 ? 'warning' : 'success';
  }

  protected getPreviewStatusIcon(preview: QuestImportPreviewViewModel): string {
    switch (this.getPreviewStatusTone(preview)) {
      case 'error':
        return 'error';
      case 'warning':
        return 'info';
      default:
        return 'check_circle';
    }
  }

  protected getPreviewStatusTitle(preview: QuestImportPreviewViewModel): string {
    switch (this.getPreviewStatusTone(preview)) {
      case 'error':
        return 'Пока есть ошибки';
      case 'warning':
        return 'В файле пока нет квестов';
      default:
        return 'Файл готов к импорту';
    }
  }

  protected getPreviewStatusText(preview: QuestImportPreviewViewModel): string {
    switch (this.getPreviewStatusTone(preview)) {
      case 'error':
        return 'Исправьте ошибки ниже и выполните предпросмотр заново.';
      case 'warning':
        return 'Добавьте хотя бы один квест в файл и запустите проверку снова.';
      default:
        return 'Можно запускать импорт. Если квест будет один, после завершения откроется его страница.';
    }
  }

  protected trackIssue(
    index: number,
    issue: QuestImportIssueViewModel,
  ): string {
    return `${issue.code}:${issue.path}:${index}`;
  }

  protected trackQuestPreview(
    index: number,
    quest: QuestImportPreviewQuestViewModel,
  ): string {
    return `${quest.title}:${index}`;
  }

  protected trackQuestionPreview(
    index: number,
    question: QuestImportPreviewQuestionViewModel,
  ): string {
    return `${question.text}:${index}`;
  }

  private async loadSelectedFile(file: File): Promise<void> {
    if (this.isBusy()) {
      return;
    }

    this.resetDropZoneState();

    if (!isSupportedImportFile(file)) {
      this.selectedFile.set(null);
      this.fileContent.set('');
      this.preview.set(null);
      this.previewedContent.set(null);
      this.actionErrorMessage.set(
        'Поддерживаются только файлы JSON (.json).',
      );
      return;
    }

    if (file.size > QUEST_IMPORT_MAX_CONTENT_BYTES) {
      this.selectedFile.set(null);
      this.fileContent.set('');
      this.preview.set(null);
      this.previewedContent.set(null);
      this.actionErrorMessage.set(
        `Файл слишком большой. Поддерживается импорт до ${this.maxFileSizeLabel} и не более ${this.maxQuestsPerFile} квестов в одном файле.`,
      );
      return;
    }

    this.selectedFile.set(file);
    this.preview.set(null);
    this.previewedContent.set(null);
    this.actionErrorMessage.set(null);
    this.isReadingFile.set(true);

    try {
      const content = await file.text();
      this.fileContent.set(content);

      if (!content.trim()) {
        this.actionErrorMessage.set(
          'Выбранный файл пустой. Подготовьте данные и попробуйте ещё раз.',
        );
      }
    } catch {
      this.selectedFile.set(null);
      this.fileContent.set('');
      this.actionErrorMessage.set(
        'Не удалось прочитать файл. Попробуйте выбрать его снова.',
      );
    } finally {
      this.isReadingFile.set(false);
    }
  }

  private hasDraggedFiles(event: DragEvent): boolean {
    return Array.from(event.dataTransfer?.types ?? []).includes('Files');
  }

  private resetDropZoneState(): void {
    this.dropZoneDragDepth = 0;
    this.isDropZoneActive.set(false);
  }
}

const ISSUE_MESSAGE_BY_CODE: Record<string, string> = {
  INVALID_JSON: 'Не удалось прочитать JSON-файл.',
  INVALID_IMPORT_SCHEMA:
    'Структура файла не соответствует формату импорта.',
  IMPORT_CONTENT_TOO_LARGE:
    `Размер файла превышает лимит в ${QUEST_IMPORT_MAX_CONTENT_SIZE_LABEL}.`,
  TOO_MANY_QUESTS_IN_FILE:
    'В одном файле допускается не более 50 квестов.',
  EMPTY_QUEST_TITLE: 'Название квеста не должно быть пустым.',
  DUPLICATE_QUEST_TITLE_IN_FILE:
    'Названия квестов внутри одного файла должны быть уникальными.',
  QUEST_TITLE_ALREADY_EXISTS:
    'Квест с таким названием уже существует в системе.',
  EMPTY_QUESTION_TEXT: 'Текст вопроса не должен быть пустым.',
  QUESTION_NEEDS_MORE_ANSWERS:
    'У вопроса должно быть не меньше двух вариантов ответа.',
  QUESTION_NEEDS_CORRECT_ANSWER:
    'У вопроса должен быть хотя бы один правильный ответ.',
  EMPTY_ANSWER_TEXT: 'Текст ответа не должен быть пустым.',
  DUPLICATE_ANSWER_TEXT_IN_QUESTION:
    'Ответы внутри одного вопроса должны быть уникальными.',
};

function formatFileSize(sizeInBytes: number): string {
  if (sizeInBytes < 1024) {
    return `${sizeInBytes} Б`;
  }

  if (sizeInBytes < 1024 * 1024) {
    return `${(sizeInBytes / 1024).toFixed(1)} КБ`;
  }

  return `${(sizeInBytes / (1024 * 1024)).toFixed(2)} МБ`;
}

function isSupportedImportFile(file: File): boolean {
  const normalizedName = file.name.trim().toLowerCase();
  const normalizedType = file.type.trim().toLowerCase();

  return (
    normalizedName.endsWith('.json') ||
    normalizedType === 'application/json' ||
    normalizedType === 'text/json' ||
    normalizedType.endsWith('+json')
  );
}
