import { Injectable, inject } from '@angular/core';
import {
  MatSnackBar,
  MatSnackBarConfig,
  MatSnackBarHorizontalPosition,
  MatSnackBarVerticalPosition,
} from '@angular/material/snack-bar';

type ToastKind = 'info' | 'success' | 'error';

const DEFAULT_DURATION_MS = 3_000;

@Injectable({ providedIn: 'root' })
export class QaToastService {
  private readonly snackBar = inject(MatSnackBar);

  info(message: string, action = 'OK'): void {
    this.open('info', message, action);
  }

  success(message: string, action = 'OK'): void {
    this.open('success', message, action);
  }

  error(message: string, action = 'Закрыть'): void {
    this.open('error', message, action, { duration: 6_000 });
  }

  private open(
    kind: ToastKind,
    message: string,
    action: string,
    overrides: MatSnackBarConfig = {},
  ): void {
    const config: MatSnackBarConfig = {
      duration: DEFAULT_DURATION_MS,
      horizontalPosition: 'right' satisfies MatSnackBarHorizontalPosition,
      verticalPosition: 'top' satisfies MatSnackBarVerticalPosition,
      panelClass: [`qa-toast`, `qa-toast--${kind}`],
      ...overrides,
    };

    this.snackBar.open(message, action, config);
  }
}
