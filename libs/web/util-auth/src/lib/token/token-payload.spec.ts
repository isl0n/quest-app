import {
  getAuthRoleFromToken,
  parseAuthTokenPayload,
} from './token-payload';

function toBase64Url(value: string): string {
  return btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/u, '');
}

function createToken(payload: unknown): string {
  return `header.${toBase64Url(JSON.stringify(payload))}.signature`;
}

describe('auth token payload helpers', () => {
  it('parses a valid JWT payload', () => {
    const token = createToken({
      sub: 'user-1',
      email: 'user@example.com',
      role: 'ADMIN',
      exp: 1000,
    });

    expect(parseAuthTokenPayload(token)).toEqual({
      sub: 'user-1',
      email: 'user@example.com',
      role: 'ADMIN',
      exp: 1000,
    });
  });

  it('returns null for empty tokens and tokens without a payload segment', () => {
    expect(parseAuthTokenPayload(null)).toBeNull();
    expect(parseAuthTokenPayload(undefined)).toBeNull();
    expect(parseAuthTokenPayload('')).toBeNull();
    expect(parseAuthTokenPayload('header')).toBeNull();
    expect(parseAuthTokenPayload('header.signature')).toBeNull();
  });

  it('returns null for invalid base64url payloads', () => {
    expect(parseAuthTokenPayload('header.*.signature')).toBeNull();
  });

  it('returns null when the decoded payload is not valid JSON', () => {
    const token = `header.${toBase64Url('not-json')}.signature`;

    expect(parseAuthTokenPayload(token)).toBeNull();
  });

  it('extracts supported auth roles from the token payload', () => {
    expect(getAuthRoleFromToken(createToken({ role: 'ADMIN' }))).toBe('ADMIN');
    expect(getAuthRoleFromToken(createToken({ role: 'USER' }))).toBe('USER');
  });

  it('returns null for missing or unsupported roles', () => {
    expect(getAuthRoleFromToken(createToken({}))).toBeNull();
    expect(getAuthRoleFromToken(createToken({ role: 'SUPERADMIN' }))).toBeNull();
    expect(getAuthRoleFromToken('header.*.signature')).toBeNull();
  });
});
