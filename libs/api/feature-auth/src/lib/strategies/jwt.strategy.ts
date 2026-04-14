import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import type { Algorithm } from 'jsonwebtoken';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { JwtPayload } from '@quest-app/api-util-authz';
import { env } from '@quest-app/shared-env';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: env.JWT_SECRET,
      ignoreExpiration: false,
      algorithms: [env.JWT_ALGORITHM as Algorithm]
    });
  }

  validate(payload: JwtPayload) {
    // то, что вернём здесь — попадёт в req.user
    return { id: payload.sub, email: payload.email, role: payload.role };
  }
}
