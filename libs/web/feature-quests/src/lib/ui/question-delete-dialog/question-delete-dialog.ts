import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';

export interface QuestionDeleteDialogData {
  text: string;
  order: number;
  answerCount: number;
  correctAnswerCount: number;
}

@Component({
  selector: 'qa-question-delete-dialog',
  standalone: true,
  imports: [MatButtonModule, MatDialogModule],
  templateUrl: './question-delete-dialog.html',
  styleUrl: './question-delete-dialog.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuestionDeleteDialogComponent {
  protected readonly data = inject<QuestionDeleteDialogData>(MAT_DIALOG_DATA);

  private readonly dialogRef = inject(
    MatDialogRef<QuestionDeleteDialogComponent, boolean | undefined>
  );

  protected close(): void {
    this.dialogRef.close();
  }

  protected confirm(): void {
    this.dialogRef.close(true);
  }
}
