import { ExtractJwt, Strategy } from 'passport-jwt';

import { JwtPayload } from '@quest-app/api-util-authz';
import { env } from '@quest-app/shared-env';

import { JwtStrategy } from './jwt.strategy';

jest.mock('passport-jwt', () => ({
  ExtractJwt: {
    fromAuthHeaderAsBearerToken: jest.fn(() => 'jwt-extractor')
  },
  Strategy: jest.fn().mockImplementation(function (this: { name: string }) {
    this.name = 'jwt';
  })
}));

describe('JwtStrategy', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    const service = new JwtStrategy();
    expect(service).toBeDefined();
  });

  it('should configure passport-jwt strategy with expected options', () => {
    new JwtStrategy();

    expect(ExtractJwt.fromAuthHeaderAsBearerToken).toHaveBeenCalledTimes(1);
    expect(Strategy).toHaveBeenCalledWith(
      {
        jwtFromRequest: 'jwt-extractor',
        secretOrKey: env.JWT_SECRET,
        ignoreExpiration: false,
        algorithms: [env.JWT_ALGORITHM]
      },
      expect.any(Function)
    );
  });

  it('should map payload to req.user shape in validate', () => {
    const service = new JwtStrategy();
    const payload = {
      sub: 'user-1',
      email: 'user@test.dev',
      role: 'admin'
    } as JwtPayload;

    expect(service.validate(payload)).toEqual({
      id: 'user-1',
      email: 'user@test.dev',
      role: 'admin'
    });
  });
});
