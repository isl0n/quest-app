import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { vi } from 'vitest';

import {
  QaResultArchiveDialogComponent,
  type ResultArchiveDialogData,
} from './result-archive-dialog';

describe('QaResultArchiveDialogComponent', () => {
  let fixture: ComponentFixture<QaResultArchiveDialogComponent>;
  let dialogRefMock: { close: ReturnType<typeof vi.fn> };

  const dialogData: ResultArchiveDialogData = {
    title: 'Квест про дракона',
    subtitle: 'Тестовый прогон',
    completedAt: '2026-03-29T10:15:00.000Z',
    score: 7,
  };

  beforeEach(async () => {
    dialogRefMock = {
      close: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [QaResultArchiveDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: dialogData },
        { provide: MatDialogRef, useValue: dialogRefMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(QaResultArchiveDialogComponent);
    fixture.detectChanges();
  });

  it('closes without payload when the cancel button is clicked', () => {
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    const cancelButton = buttons.find((button) => button.textContent?.includes('Отмена'));

    expect(cancelButton).toBeTruthy();

    cancelButton?.click();

    expect(dialogRefMock.close).toHaveBeenCalledTimes(1);
    expect(dialogRefMock.close).toHaveBeenCalledWith();
  });

  it('trims the reason before confirming archive transfer', () => {
    const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    const confirmButton = buttons.find((button) =>
      button.textContent?.includes('Перенести в архив'),
    );

    textarea.value = '  дубль результата  ';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    confirmButton?.click();

    expect(dialogRefMock.close).toHaveBeenCalledWith({
      reason: 'дубль результата',
    });
  });

  it('sends null as reason when the textarea contains only whitespace', () => {
    const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;

    textarea.value = '   ';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    (fixture.componentInstance as unknown as { confirm(): void }).confirm();

    expect(dialogRefMock.close).toHaveBeenCalledWith({
      reason: null,
    });
  });

  it('renders the optional subtitle and the archive details when subtitle is present', () => {
    const text = fixture.nativeElement.textContent ?? '';
    const subtitle = fixture.nativeElement.querySelector(
      '.qa-result-archive-dialog__subtitle'
    ) as HTMLElement | null;

    expect(text).toContain('Тестовый прогон');
    expect(text).toContain('Баллы: 7');
    expect(subtitle?.textContent).toContain('Тестовый прогон');
  });

  it('renders dialog data and hides the subtitle block when subtitle is absent', async () => {
    TestBed.resetTestingModule();
    dialogRefMock = {
      close: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [QaResultArchiveDialogComponent],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            title: 'Квест без подзаголовка',
            subtitle: null,
            completedAt: '2026-03-29T10:15:00.000Z',
            score: 9,
          } satisfies ResultArchiveDialogData,
        },
        { provide: MatDialogRef, useValue: dialogRefMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(QaResultArchiveDialogComponent);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent ?? '';

    expect(text).toContain('Перенести результат в архив?');
    expect(text).toContain('Квест без подзаголовка');
    expect(text).toContain('Баллы: 9');
    expect(
      fixture.nativeElement.querySelector('.qa-result-archive-dialog__subtitle'),
    ).toBeNull();
  });
});
