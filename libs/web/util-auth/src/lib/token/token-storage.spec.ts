import {
  clearAuthToken,
  getAuthToken,
  getAuthTokenStorageKey,
  hasAuthToken,
  setAuthToken,
} from './token-storage';

describe('token storage helpers', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('stores and reads the auth token using the stable storage key', () => {
    expect(getAuthTokenStorageKey()).toBe('qa.token');

    setAuthToken('token-123');

    expect(localStorage.getItem(getAuthTokenStorageKey())).toBe('token-123');
    expect(getAuthToken()).toBe('token-123');
    expect(hasAuthToken()).toBe(true);
  });

  it('clears the stored token', () => {
    setAuthToken('token-123');

    clearAuthToken();

    expect(localStorage.getItem(getAuthTokenStorageKey())).toBeNull();
    expect(getAuthToken()).toBeNull();
    expect(hasAuthToken()).toBe(false);
  });

  it('returns null when storage read fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });

    expect(getAuthToken()).toBeNull();
    expect(hasAuthToken()).toBe(false);
  });

  it('swallows storage write and remove failures', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });

    expect(() => setAuthToken('token-123')).not.toThrow();
    expect(() => clearAuthToken()).not.toThrow();
  });
});
