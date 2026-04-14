import { AuthUser } from '../contracts/auth-session.contract';
import {
  clearAuthUser,
  getAuthUser,
  getAuthUserStorageKey,
  setAuthUser,
} from './auth-user.storage';

const AUTH_USER_FIXTURE: AuthUser = {
  id: 'user-1',
  email: 'admin@example.com',
  userName: 'admin',
  role: 'ADMIN',
};

describe('auth user storage helpers', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('stores and reads the serialized auth user using the stable storage key', () => {
    expect(getAuthUserStorageKey()).toBe('qa.me');

    setAuthUser(AUTH_USER_FIXTURE);

    expect(localStorage.getItem(getAuthUserStorageKey())).toBe(
      JSON.stringify(AUTH_USER_FIXTURE),
    );
    expect(getAuthUser()).toEqual(AUTH_USER_FIXTURE);
  });

  it('clears the stored auth user', () => {
    setAuthUser(AUTH_USER_FIXTURE);

    clearAuthUser();

    expect(localStorage.getItem(getAuthUserStorageKey())).toBeNull();
    expect(getAuthUser()).toBeNull();
  });

  it('returns null for malformed stored json', () => {
    localStorage.setItem(getAuthUserStorageKey(), '{not-json');

    expect(getAuthUser()).toBeNull();
  });

  it('returns null for values that do not match the auth user contract', () => {
    localStorage.setItem(
      getAuthUserStorageKey(),
      JSON.stringify({
        ...AUTH_USER_FIXTURE,
        role: 'SUPERADMIN',
      }),
    );

    expect(getAuthUser()).toBeNull();
  });

  it('returns null when storage read fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });

    expect(getAuthUser()).toBeNull();
  });

  it('swallows storage write and remove failures', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });

    expect(() => setAuthUser(AUTH_USER_FIXTURE)).not.toThrow();
    expect(() => clearAuthUser()).not.toThrow();
  });
});
