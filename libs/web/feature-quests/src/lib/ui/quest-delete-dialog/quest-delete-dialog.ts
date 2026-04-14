import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';

export interface QuestDeleteDialogData {
  title: string;
}

@Component({
  selector: 'qa-quest-delete-dialog',
  standalone: true,
  imports: [MatButtonModule, MatDialogModule],
  templateUrl: './quest-delete-dialog.html',
  styleUrl: './quest-delete-dialog.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuestDeleteDialogComponent {
  protected readonly data = inject<QuestDeleteDialogData>(MAT_DIALOG_DATA);

  private readonly dialogRef = inject(
    MatDialogRef<QuestDeleteDialogComponent, boolean | undefined>
  );

  protected close(): void {
    this.dialogRef.close();
  }

  protected confirm(): void {
    this.dialogRef.close(true);
  }
}
