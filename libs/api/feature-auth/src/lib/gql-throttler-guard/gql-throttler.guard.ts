import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { GqlExecutionContext } from '@nestjs/graphql';

type HttpLike = Record<string, unknown> & {
  res?: Record<string, unknown>;
};

type GqlContextLike = Record<string, unknown> & {
  req?: HttpLike;
  request?: HttpLike;
  res?: Record<string, unknown>;
  response?: Record<string, unknown>;
};

@Injectable()
export class GqlThrottlerGuard extends ThrottlerGuard {
  override getRequestResponse(
    context: ExecutionContext,
  ): { req: HttpLike; res: Record<string, unknown> } {
    const gqlCtx = GqlExecutionContext.create(context).getContext<GqlContextLike>();
    const req = gqlCtx?.req ?? gqlCtx?.request ?? gqlCtx;
    const res = gqlCtx?.res ?? gqlCtx?.response ?? req.res ?? {};
    return { req, res };
  }
}
