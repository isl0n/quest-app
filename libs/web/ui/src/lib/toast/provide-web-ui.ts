import {
  EnvironmentProviders,
  importProvidersFrom,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  inject,
} from '@angular/core';
import { MatPaginatorIntl } from '@angular/material/paginator';
import {
  MAT_SNACK_BAR_DEFAULT_OPTIONS,
  MatSnackBarConfig,
  MatSnackBarModule,
} from '@angular/material/snack-bar';

import { createMatPaginatorIntl } from '../paginator/mat-paginator-intl';
import { ThemeService } from '../theme/theme.service';

export function provideWebUi(): EnvironmentProviders {
  return makeEnvironmentProviders([
    importProvidersFrom(MatSnackBarModule),
    provideEnvironmentInitializer(() => inject(ThemeService).init()),
    {
      provide: MatPaginatorIntl,
      useFactory: createMatPaginatorIntl,
    },
    {
      provide: MAT_SNACK_BAR_DEFAULT_OPTIONS,
      useValue: {
        duration: 3_000,
        horizontalPosition: 'right',
        verticalPosition: 'top',
      } satisfies MatSnackBarConfig,
    },
  ]);
}
