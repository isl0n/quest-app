import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';

import { AUTH_SESSION } from '@quest-app/web-util-auth';

import { AuthStore } from '../store/auth.store';

export function provideWebDataAccessAuth(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: AUTH_SESSION, useExisting: AuthStore },
  ]);
}
