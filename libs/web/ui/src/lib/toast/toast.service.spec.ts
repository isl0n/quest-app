import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { vi } from 'vitest';

import { QaToastService } from './toast.service';

describe('QaToastService', () => {
  let service: QaToastService;
  let snackBarMock: { open: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();

    snackBarMock = {
      open: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        QaToastService,
        { provide: MatSnackBar, useValue: snackBarMock },
      ],
    });

    service = TestBed.inject(QaToastService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('shows info toasts with the default action and base snackbar config', () => {
    service.info('Данные обновлены');

    expect(snackBarMock.open).toHaveBeenCalledWith('Данные обновлены', 'OK', {
      duration: 3000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: ['qa-toast', 'qa-toast--info'],
    });
  });

  it('shows success toasts with a custom action while keeping the shared config', () => {
    service.success('Профиль сохранён', 'Отлично');

    expect(snackBarMock.open).toHaveBeenCalledWith('Профиль сохранён', 'Отлично', {
      duration: 3000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: ['qa-toast', 'qa-toast--success'],
    });
  });

  it('shows error toasts with extended duration and the close action by default', () => {
    service.error('Не удалось сохранить изменения');

    expect(snackBarMock.open).toHaveBeenCalledWith(
      'Не удалось сохранить изменения',
      'Закрыть',
      {
        duration: 6000,
        horizontalPosition: 'right',
        verticalPosition: 'top',
        panelClass: ['qa-toast', 'qa-toast--error'],
      },
    );
  });

  it('allows overriding the default error action without losing the error styling', () => {
    service.error('Сессия истекла', 'Войти заново');

    expect(snackBarMock.open).toHaveBeenCalledWith('Сессия истекла', 'Войти заново', {
      duration: 6000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: ['qa-toast', 'qa-toast--error'],
    });
  });

  it('supports custom info actions and the default success action', () => {
    service.info('Новый комментарий', 'Понятно');
    service.success('Сохранено');

    expect(snackBarMock.open).toHaveBeenNthCalledWith(1, 'Новый комментарий', 'Понятно', {
      duration: 3000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: ['qa-toast', 'qa-toast--info'],
    });
    expect(snackBarMock.open).toHaveBeenNthCalledWith(2, 'Сохранено', 'OK', {
      duration: 3000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: ['qa-toast', 'qa-toast--success'],
    });
  });
});
