import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { vi } from 'vitest';

import {
  QuestionDeleteDialogComponent,
  type QuestionDeleteDialogData
} from './question-delete-dialog';

describe('QuestionDeleteDialogComponent', () => {
  let fixture: ComponentFixture<QuestionDeleteDialogComponent>;
  let dialogRefMock: { close: ReturnType<typeof vi.fn> };

  const dialogData: QuestionDeleteDialogData = {
    text: 'Какой ответ правильный?',
    order: 3,
    answerCount: 4,
    correctAnswerCount: 1
  };

  beforeEach(async () => {
    dialogRefMock = {
      close: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [QuestionDeleteDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: dialogData },
        { provide: MatDialogRef, useValue: dialogRefMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(QuestionDeleteDialogComponent);
    fixture.detectChanges();
  });

  it('renders the question metadata in the confirmation copy', () => {
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('№3');
    expect(text).toContain('Ответов: 4');
    expect(text).toContain('Правильных: 1');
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

  it('renders destructive hint and zero-correct-answer branch for another question payload', async () => {
    TestBed.resetTestingModule();
    dialogRefMock = {
      close: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [QuestionDeleteDialogComponent],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            text: 'Без правильных ответов',
            order: 8,
            answerCount: 0,
            correctAnswerCount: 0
          } satisfies QuestionDeleteDialogData
        },
        { provide: MatDialogRef, useValue: dialogRefMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(QuestionDeleteDialogComponent);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('№8');
    expect(text).toContain('Ответов: 0');
    expect(text).toContain('Правильных: 0');
    expect(text).toContain('Вместе с вопросом удалятся и все ответы.');
    expect(text).toContain('Удалить вопрос');
  });
});
