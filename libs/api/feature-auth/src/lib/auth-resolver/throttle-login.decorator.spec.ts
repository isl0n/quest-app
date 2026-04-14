import { env } from '@quest-app/shared-env';

import { ThrottleLogin } from './throttle-login.decorator';

const THROTTLER_LIMIT = 'THROTTLER:LIMIT';
const THROTTLER_TTL = 'THROTTLER:TTL';

describe('ThrottleLogin', () => {
  it('stores login rate-limit metadata for the default throttler bucket', () => {
    class TestResolver {
      @ThrottleLogin()
      login(): undefined {
        return undefined;
      }
    }

    const handler = TestResolver.prototype.login;

    expect(Reflect.getMetadata(`${THROTTLER_TTL}default`, handler)).toBe(
      env.AUTH_RATE_LIMIT_TTL
    );
    expect(Reflect.getMetadata(`${THROTTLER_LIMIT}default`, handler)).toBe(
      env.AUTH_RATE_LIMIT_LOGIN
    );
  });
});
