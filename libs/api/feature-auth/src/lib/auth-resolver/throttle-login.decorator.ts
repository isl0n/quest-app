import { Throttle } from '@nestjs/throttler';

import { env } from '@quest-app/shared-env';

export const ThrottleLogin = () =>
  Throttle({
    default: {
      ttl: env.AUTH_RATE_LIMIT_TTL,
      limit: env.AUTH_RATE_LIMIT_LOGIN
    }
  });
