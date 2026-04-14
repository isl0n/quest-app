import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { vi } from 'vitest';

import {
  AnswerDeleteDialogComponent,
  type AnswerDeleteDialogData
} from './answer-delete-dialog';

describe('AnswerDeleteDialogComponent', () => {
  let fixture: ComponentFixture<AnswerDeleteDialogComponent>;
  let dialogRefMock: { close: ReturnType<typeof vi.fn> };

  const dialogData: AnswerDeleteDialogData = {
    text: 'Ответ Б',
    isCorrect: true,
    questionOrder: 2,
    questionText: 'Какой ответ выбрать?'
  };

  beforeEach(async () => {
    dialogRefMock = {
      close: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [AnswerDeleteDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: dialogData },
        { provide: MatDialogRef, useValue: dialogRefMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AnswerDeleteDialogComponent);
    fixture.detectChanges();
  });

  it('renders answer metadata in the confirmation copy', () => {
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Ответ из вопроса');
    expect(text).toContain('№2');
    expect(text).toContain('Ответ Б');
    expect(text).toContain('Правильный ответ');
    expect(text).toContain('Вопрос: Какой ответ выбрать?');
  });

  it('closes without payload on cancel and with true on confirm', () => {
    const component = fixture.componentInstance as unknown as {
      close(): void;
      confirm(): void;
    };

    component.close();
    component.confirm();

    expect(dialogRefMock.close).toHaveBeenNthCalledWith(1);
    expect(dialogRefMock.close).toHaveBeenNthCalledWith(2, true);
  });

  it('renders the ordinary-answer branch and destructive hint for another payload', async () => {
    TestBed.resetTestingModule();
    dialogRefMock = {
      close: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [AnswerDeleteDialogComponent],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            text: 'Неправильный вариант',
            isCorrect: false,
            questionOrder: 5,
            questionText: 'Как открыть дверь?'
          } satisfies AnswerDeleteDialogData
        },
        { provide: MatDialogRef, useValue: dialogRefMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AnswerDeleteDialogComponent);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('№5');
    expect(text).toContain('Неправильный вариант');
    expect(text).toContain('Обычный ответ');
    expect(text).toContain('Вопрос: Как открыть дверь?');
    expect(text).toContain('Сам вопрос останется.');
    expect(text).toContain('Удалить ответ');
  });
});
