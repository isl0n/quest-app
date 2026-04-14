import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';

import { User } from '@quest-app/api-data-access-prisma/gql';
import {
  CurrentUser,
  GqlAuthGuard,
  RequestUser
} from '@quest-app/api-util-authz';

import { AuthPayload } from '../dto/auth.payload';
import { ChangeMyPasswordInput } from '../dto/change-my-password.input';
import { LoginInput } from '../dto/login.input';
import { GqlThrottlerGuard } from '../gql-throttler-guard/gql-throttler.guard';
import { AuthService } from './auth.service';
import { ThrottleLogin } from './throttle-login.decorator';

@Resolver()
export class AuthResolver {
  constructor(private readonly auth: AuthService) {}

  @UseGuards(GqlThrottlerGuard)
  @ThrottleLogin()
  @Mutation(() => AuthPayload)
  login(@Args('input') input: LoginInput) {
    return this.auth.login(input.email, input.password);
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => User)
  async me(@CurrentUser() user: { id: string }) {
    return this.auth.me(user.id);
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => Boolean)
  async changeMyPassword(
    @Args('input', { type: () => ChangeMyPasswordInput })
    input: ChangeMyPasswordInput,
    @CurrentUser() user: RequestUser
  ) {
    return this.auth.changeMyPassword(
      user.id,
      input.currentPassword,
      input.newPassword
    );
  }
}
