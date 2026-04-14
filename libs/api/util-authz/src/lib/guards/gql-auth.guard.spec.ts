import { GqlAuthGuard } from './gql-auth.guard';
import { GqlExecutionContext } from '@nestjs/graphql';
import { ExecutionContext } from '@nestjs/common';

describe('GqlAuthGuard', () => {
  it('should be defined', () => {
    expect(new GqlAuthGuard()).toBeDefined();
  });

  it('should return req from graphql context', () => {
    const guard = new GqlAuthGuard();
    const context = {} as ExecutionContext;
    const req = { user: { id: '1' } };
    const getContext = jest.fn().mockReturnValue({ req });

    const createSpy = jest
      .spyOn(GqlExecutionContext, 'create')
      .mockReturnValue({ getContext } as unknown as GqlExecutionContext);

    expect(guard.getRequest(context)).toBe(req);
    expect(createSpy).toHaveBeenCalledWith(context);
    expect(getContext).toHaveBeenCalledTimes(1);

    createSpy.mockRestore();
  });
});
