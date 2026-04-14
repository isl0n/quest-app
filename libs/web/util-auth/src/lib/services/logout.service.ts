import { Injectable, inject } from '@angular/core';
import { NavigationExtras, Router } from '@angular/router';

import { createLoginRedirect } from '../redirects/auth-redirects';
import {
  AUTH_LOGOUT_HANDLER,
  type LogoutReason
} from '../contracts/logout-handler.contract';
import { AuthSessionService } from './auth-session.service';

interface LogoutOptions {
  reason?: LogoutReason;
  preserveReturnUrl?: boolean;
  navigationExtras?: NavigationExtras;
}

const VIEW_STATE_STORAGE_KEYS = [
  'qa.view.quests',
  'qa.view.users',
  'qa.view.archive',
  'qa.view.profileResults',
] as const;

@Injectable({ providedIn: 'root' })
export class LogoutService {
  private readonly authSession = inject(AuthSessionService);
  private readonly router = inject(Router);
  private readonly logoutHandler = inject(AUTH_LOGOUT_HANDLER, {
    optional: true
  });

  private logoutInFlight: Promise<boolean> | null = null;

  logout(options: LogoutOptions = {}): Promise<boolean> {
    if (this.logoutInFlight) {
      return this.logoutInFlight;
    }

    this.logoutInFlight = this.performLogout(options).finally(() => {
      this.logoutInFlight = null;
    });

    return this.logoutInFlight;
  }

  private async performLogout(options: LogoutOptions): Promise<boolean> {
    const reason = options.reason ?? 'manual';
    const returnUrl = options.preserveReturnUrl ? this.resolveReturnUrl() : null;

    this.authSession.clearToken();
    this.clearPersistedViewState();

    try {
      await this.logoutHandler?.onLogout({ reason });
    } catch {
      // Logout must still finish even if secondary side effects fail.
    }

    return this.router.navigateByUrl(
      createLoginRedirect(this.router, returnUrl),
      options.navigationExtras
    );
  }

  private clearPersistedViewState(): void {
    for (const key of VIEW_STATE_STORAGE_KEYS) {
      try {
        localStorage.removeItem(key);
      } catch {
        // Best effort: local view-state cleanup must not block logout.
      }
    }
  }

  private resolveReturnUrl(): string | null {
    if (this.router.url && this.router.url !== '/') {
      return this.router.url;
    }

    try {
      const pathname = globalThis.location?.pathname ?? '/';
      const search = globalThis.location?.search ?? '';
      const hash = globalThis.location?.hash ?? '';

      return `${pathname}${search}${hash}`;
    } catch {
      return this.router.url;
    }
  }
}
