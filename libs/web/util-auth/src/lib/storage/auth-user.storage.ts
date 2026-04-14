import { AuthUser } from '../contracts/auth-session.contract';
import { AuthRole } from '../token/token-payload';

const USER_KEY = 'qa.me';

function isAuthRole(value: unknown): value is AuthRole {
  return value === 'ADMIN' || value === 'USER';
}

function isAuthUser(value: unknown): value is AuthUser {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'email' in value &&
    typeof value.email === 'string' &&
    'userName' in value &&
    typeof value.userName === 'string' &&
    'role' in value &&
    isAuthRole(value.role)
  );
}

export function getAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    return isAuthUser(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function setAuthUser(user: AuthUser): void {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // noop: storage may be unavailable in some environments
  }
}

export function clearAuthUser(): void {
  try {
    localStorage.removeItem(USER_KEY);
  } catch {
    // noop: storage may be unavailable in some environments
  }
}

export function getAuthUserStorageKey(): string {
  return USER_KEY;
}
