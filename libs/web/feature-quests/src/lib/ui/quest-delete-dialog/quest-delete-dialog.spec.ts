import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { vi } from 'vitest';

import {
  QuestDeleteDialogComponent,
  type QuestDeleteDialogData
} from './quest-delete-dialog';

describe('QuestDeleteDialogComponent', () => {
  let fixture: ComponentFixture<QuestDeleteDialogComponent>;
  let dialogRefMock: { close: ReturnType<typeof vi.fn> };

  const dialogData: QuestDeleteDialogData = {
    title: 'Космический квест'
  };

  beforeEach(async () => {
    dialogRefMock = {
      close: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [QuestDeleteDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: dialogData },
        { provide: MatDialogRef, useValue: dialogRefMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(QuestDeleteDialogComponent);
    fixture.detectChanges();
  });

  it('renders the quest title in the confirmation copy', () => {
    expect(fixture.nativeElement.textContent).toContain('Космический квест');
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
});
