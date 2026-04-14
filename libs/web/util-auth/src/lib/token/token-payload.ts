export type AuthRole = 'ADMIN' | 'USER';

export interface AuthTokenPayload {
  sub?: string;
  email?: string;
  role?: string;
  exp?: number;
  iat?: number;
}

function decodeBase64Url(input: string): string | null {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    return atob(padded);
  } catch {
    return null;
  }
}

export function parseAuthTokenPayload(
  token: string | null | undefined,
): AuthTokenPayload | null {
  if (!token) return null;

  const [, payload] = token.split('.');
  if (!payload) return null;

  const decoded = decodeBase64Url(payload);
  if (!decoded) return null;

  try {
    return JSON.parse(decoded) as AuthTokenPayload;
  } catch {
    return null;
  }
}

export function getAuthRoleFromToken(
  token: string | null | undefined,
): AuthRole | null {
  const role = parseAuthTokenPayload(token)?.role;
  return role === 'ADMIN' || role === 'USER' ? role : null;
}
