const TOKEN_KEY = 'qa.token';

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function hasAuthToken(): boolean {
  return !!getAuthToken();
}

export function setAuthToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // noop: storage may be unavailable in some environments
  }
}

export function clearAuthToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // noop: storage may be unavailable in some environments
  }
}

export function getAuthTokenStorageKey(): string {
  return TOKEN_KEY;
}
