import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';

export interface AnswerDeleteDialogData {
  text: string;
  isCorrect: boolean;
  questionOrder: number;
  questionText: string;
}

@Component({
  selector: 'qa-answer-delete-dialog',
  standalone: true,
  imports: [MatButtonModule, MatDialogModule],
  templateUrl: './answer-delete-dialog.html',
  styleUrl: './answer-delete-dialog.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AnswerDeleteDialogComponent {
  protected readonly data = inject<AnswerDeleteDialogData>(MAT_DIALOG_DATA);

  private readonly dialogRef = inject(
    MatDialogRef<AnswerDeleteDialogComponent, boolean | undefined>
  );

  protected close(): void {
    this.dialogRef.close();
  }

  protected confirm(): void {
    this.dialogRef.close(true);
  }
}
