import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { vi } from 'vitest';

import {
  AdminResetPasswordDialogComponent,
  type AdminResetPasswordDialogData
} from './admin-reset-password-dialog';

describe('AdminResetPasswordDialogComponent', () => {
  let fixture: ComponentFixture<AdminResetPasswordDialogComponent>;
  let dialogRefMock: { close: ReturnType<typeof vi.fn> };

  const dialogData: AdminResetPasswordDialogData = {
    userId: 'user-1',
    userName: 'roman',
    email: 'roman@example.com'
  };

  beforeEach(async () => {
    dialogRefMock = {
      close: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [AdminResetPasswordDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: dialogData },
        { provide: MatDialogRef, useValue: dialogRefMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminResetPasswordDialogComponent);
    fixture.detectChanges();
  });

  it('closes without payload on cancel', () => {
    (fixture.componentInstance as unknown as { close(): void }).close();

    expect(dialogRefMock.close).toHaveBeenCalledWith();
  });

  it('trims the password before confirming the dialog', () => {
    const component = fixture.componentInstance as unknown as {
      passwordControl: { setValue(value: string): void };
      submit(): void;
    };

    component.passwordControl.setValue('  new-secret  ');
    component.submit();

    expect(dialogRefMock.close).toHaveBeenCalledWith('new-secret');
  });

  it('does not close when the password contains only whitespace', () => {
    const component = fixture.componentInstance as unknown as {
      passwordControl: {
        setValue(value: string): void;
        hasError(errorCode: string): boolean;
      };
      submit(): void;
    };

    component.passwordControl.setValue('   ');
    component.submit();

    expect(component.passwordControl.hasError('required')).toBe(true);
    expect(dialogRefMock.close).not.toHaveBeenCalled();
  });
});
