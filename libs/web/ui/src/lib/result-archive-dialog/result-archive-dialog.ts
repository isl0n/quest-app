import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface ResultArchiveDialogData {
  title: string;
  subtitle?: string | null;
  completedAt: string;
  score: number;
}

export interface ResultArchiveDialogResult {
  reason: string | null;
}

interface ResultArchiveDialogForm {
  reason: FormControl<string>;
}

@Component({
  selector: 'qa-result-archive-dialog',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule
  ],
  templateUrl: './result-archive-dialog.html',
  styleUrl: './result-archive-dialog.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QaResultArchiveDialogComponent {
  protected readonly data = inject<ResultArchiveDialogData>(MAT_DIALOG_DATA);
  protected readonly form = new FormGroup<ResultArchiveDialogForm>({
    reason: new FormControl('', { nonNullable: true })
  });
  protected readonly reasonControl = this.form.controls.reason;

  private readonly dialogRef = inject(
    MatDialogRef<
      QaResultArchiveDialogComponent,
      ResultArchiveDialogResult | undefined
    >
  );

  protected close(): void {
    this.dialogRef.close();
  }

  protected confirm(): void {
    const reason = this.reasonControl.value.trim();

    this.dialogRef.close({
      reason: reason ? reason : null
    });
  }
}
