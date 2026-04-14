import {
  EnvironmentProviders,
  Injectable,
  inject,
  makeEnvironmentProviders
} from '@angular/core';
import { Apollo } from 'apollo-angular';

import {
  AUTH_LOGOUT_HANDLER,
  AuthLogoutContext,
  AuthLogoutHandler
} from '@quest-app/web-util-auth';
import { QaToastService } from '@quest-app/web-ui';

@Injectable()
class AppAuthLogoutHandler implements AuthLogoutHandler {
  private readonly apollo = inject(Apollo);
  private readonly toast = inject(QaToastService);

  async onLogout(context: AuthLogoutContext): Promise<void> {
    try {
      await this.apollo.client.clearStore();
    } catch {
      // Best effort: cache cleanup must not block logout.
    }

    if (context.reason === 'expired') {
      this.toast.error('Время сессии истекло. Войдите ещё раз.');
    }
  }
}

export function provideAppAuthLogoutHandler(): EnvironmentProviders {
  return makeEnvironmentProviders([
    AppAuthLogoutHandler,
    {
      provide: AUTH_LOGOUT_HANDLER,
      useExisting: AppAuthLogoutHandler
    }
  ]);
}
