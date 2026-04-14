import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { Roles, RolesGuard, GqlAuthGuard } from '@quest-app/api-util-authz';
import { Role, SortOrder, User, UserCount } from '@quest-app/api-data-access-prisma/gql';
import { Prisma } from '@quest-app/api-data-access-prisma/prisma';
import { UserService } from '../user-service/user.service';
import { UserCountLoader } from './user-count.loader';
import {
  AdminCreateUserInput,
  AdminResetPasswordInput,
  AdminUpdateUserInput,
  UserListArgsDto,
  UserOrderField,
  UserPageDto,
} from '../dto';

@Resolver(() => User)
export class UserResolver {
  constructor(
    private readonly users: UserService,
    private readonly userCountLoader: UserCountLoader,
  ) {}

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Query(() => UserPageDto, { name: 'usersPage' })
  listPage(
    @Args('args', { type: () => UserListArgsDto, nullable: true })
    args?: UserListArgsDto,
  ) {
    return this.users.listUsersPage(this.buildFindManyArgs(args));
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Query(() => User, { name: 'user' })
  get(@Args('id', { type: () => ID }) id: string) {
    return this.users.getUser(id);
  }


  @ResolveField(() => UserCount, { name: '_count' })
  async resolveCount(@Parent() user: Pick<User, 'id'>): Promise<UserCount> {
    return this.userCountLoader.load(user.id);
  }

  // ---------------------------------------------------------------------------
  // Admin mutations (merged from UserAdminResolver)
  // ---------------------------------------------------------------------------

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => User)
  adminCreateUser(
    @Args('input', { type: () => AdminCreateUserInput })
    input: AdminCreateUserInput,
  ) {
    return this.users.adminCreateUser(input);
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => User)
  adminUpdateUser(
    @Args('input', { type: () => AdminUpdateUserInput })
    input: AdminUpdateUserInput,
  ) {
    return this.users.adminUpdateUser(input);
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => Boolean)
  adminResetPassword(
    @Args('input', { type: () => AdminResetPasswordInput })
    input: AdminResetPasswordInput,
  ) {
    return this.users.adminResetPassword(input);
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => Boolean)
  adminDeleteUser(@Args('id', { type: () => ID }) id: string) {
    return this.users.adminDeleteUser(id);
  }

  private buildFindManyArgs(args?: UserListArgsDto): {
    skip?: number;
    take?: number;
    where?: Prisma.UserWhereInput;
    orderBy?: Prisma.UserOrderByWithRelationInput[];
  } {
    const out: {
      skip?: number;
      take?: number;
      where?: Prisma.UserWhereInput;
      orderBy?: Prisma.UserOrderByWithRelationInput[];
    } = {};

    if (typeof args?.skip === 'number') out.skip = args.skip;
    if (typeof args?.take === 'number') out.take = args.take;

    const whereParts: Prisma.UserWhereInput[] = [];

    if (args?.filter?.emailContains?.trim()) {
      whereParts.push({
        email: {
          contains: args.filter.emailContains,
          mode: Prisma.QueryMode.insensitive,
        },
      });
    }

    if (args?.filter?.userNameContains?.trim()) {
      whereParts.push({
        userName: {
          contains: args.filter.userNameContains,
          mode: Prisma.QueryMode.insensitive,
        },
      });
    }

    if (args?.filter?.role && (args.filter.role === Role.USER || args.filter.role === Role.ADMIN)) {
      whereParts.push({ role: args.filter.role });
    }

    if (whereParts.length === 1) out.where = whereParts[0];
    if (whereParts.length > 1) out.where = { AND: whereParts };

    const orderBy = this.mapOrderBy(args?.orderBy);
    out.orderBy = orderBy.length
      ? orderBy
      : [{ email: SortOrder.asc }, { id: SortOrder.asc }];

    return out;
  }

  private mapOrderBy(
    orderBy:
      | Array<{ field: UserOrderField; direction: SortOrder }>
      | undefined,
  ): Prisma.UserOrderByWithRelationInput[] {
    if (!orderBy?.length) return [];

    return orderBy.map((x) => {
      switch (x.field) {
        case UserOrderField.UserName:
          return { userName: x.direction };
        case UserOrderField.Role:
          return { role: x.direction };
        case UserOrderField.Id:
          return { id: x.direction };
        case UserOrderField.Email:
        default:
          return { email: x.direction };
      }
    });
  }
}
