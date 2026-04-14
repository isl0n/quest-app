import { TestBed } from '@angular/core/testing';
import { MatPaginatorIntl } from '@angular/material/paginator';
import {
  MAT_SNACK_BAR_DEFAULT_OPTIONS,
  MatSnackBarConfig
} from '@angular/material/snack-bar';
import { vi } from 'vitest';

import { ThemeService } from '../theme/theme.service';
import { provideWebUi } from './provide-web-ui';

describe('provideWebUi', () => {
  const themeServiceMock = {
    init: vi.fn()
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();

    TestBed.configureTestingModule({
      providers: [
        provideWebUi(),
        { provide: ThemeService, useValue: themeServiceMock }
      ]
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('initializes theme service and exposes shared paginator/snackbar providers', () => {
    const paginatorIntl = TestBed.inject(MatPaginatorIntl);
    const snackBarDefaults = TestBed.inject<MatSnackBarConfig>(
      MAT_SNACK_BAR_DEFAULT_OPTIONS
    );

    expect(themeServiceMock.init).toHaveBeenCalledTimes(1);
    expect(paginatorIntl).toBeInstanceOf(MatPaginatorIntl);
    expect(snackBarDefaults).toEqual({
      duration: 3_000,
      horizontalPosition: 'right',
      verticalPosition: 'top'
    });
  });
});
