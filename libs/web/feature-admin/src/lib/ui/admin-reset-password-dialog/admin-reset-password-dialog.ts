import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

export interface AdminResetPasswordDialogData {
  userId: string;
  userName: string;
  email: string;
}

interface AdminResetPasswordDialogForm {
  password: FormControl<string>;
}

@Component({
  selector: 'qa-admin-reset-password-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule
  ],
  templateUrl: './admin-reset-password-dialog.html',
  styleUrl: './admin-reset-password-dialog.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminResetPasswordDialogComponent {
  protected readonly data = inject<AdminResetPasswordDialogData>(MAT_DIALOG_DATA);

  private readonly dialogRef = inject(
    MatDialogRef<AdminResetPasswordDialogComponent, string | undefined>
  );

  protected readonly hidePassword = signal(true);

  protected readonly form = new FormGroup<AdminResetPasswordDialogForm>({
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  });
  protected readonly passwordControl = this.form.controls.password;

  protected close(): void {
    this.dialogRef.close();
  }

  protected togglePasswordVisibility(): void {
    this.hidePassword.update((value) => !value);
  }

  protected submit(): void {
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    const password = this.form.controls.password.value.trim();

    if (!password) {
      this.form.controls.password.setErrors({ required: true });
      return;
    }

    this.dialogRef.close(password);
  }
}
