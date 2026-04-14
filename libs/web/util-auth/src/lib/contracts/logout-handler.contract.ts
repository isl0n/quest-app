import { InjectionToken } from '@angular/core';

export type LogoutReason = 'manual' | 'expired';

export interface AuthLogoutContext {
  reason: LogoutReason;
}

export interface AuthLogoutHandler {
  onLogout(context: AuthLogoutContext): Promise<void> | void;
}

export const AUTH_LOGOUT_HANDLER = new InjectionToken<AuthLogoutHandler>(
  'AUTH_LOGOUT_HANDLER'
);
