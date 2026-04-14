import {
  ApplicationConfig,
  Injectable,
  inject,
  provideBrowserGlobalErrorListeners
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import {
  RouterStateSnapshot,
  TitleStrategy,
  provideRouter
} from '@angular/router';

import { provideWebDataAccessAuth } from '@quest-app/web-data-access-auth';
import { provideWebDataAccessGql } from '@quest-app/web-data-access-gql';
import { provideWebUi } from '@quest-app/web-ui';

import { appRoutes } from './app.routes';
import { provideAppAuthLogoutHandler } from './auth/provide-app-auth-logout-handler';

@Injectable()
class QaTitleStrategy extends TitleStrategy {
  readonly title = inject(Title);

  constructor() {
    super();
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const routeTitle = this.buildTitle(snapshot);
    this.title.setTitle(routeTitle ? `${routeTitle} — Квесты` : 'Квесты');
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideWebUi(),
    provideWebDataAccessAuth(),
    provideWebDataAccessGql(),
    provideAppAuthLogoutHandler(),
    provideRouter(appRoutes),
    { provide: TitleStrategy, useClass: QaTitleStrategy }
  ]
};
