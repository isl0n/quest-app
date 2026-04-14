import { Field, InputType, Int, registerEnumType } from '@nestjs/graphql';
import { Role, SortOrder } from '@quest-app/api-data-access-prisma/gql';

/**
 * Публичные DTO для admin-экрана Users.
 *
 * Это НЕ Prisma `UserWhereInput`/`UserOrderBy...`.
 */

export enum UserOrderField {
  Email = 'Email',
  UserName = 'UserName',
  Role = 'Role',
  Id = 'Id',
}

registerEnumType(UserOrderField, { name: 'UserOrderField' });

@InputType('UserOrderByInput')
export class UserOrderByInputDto {
  @Field(() => UserOrderField)
  field!: UserOrderField;

  @Field(() => SortOrder, { defaultValue: SortOrder.asc })
  direction: SortOrder = SortOrder.asc;
}

@InputType('UserFilterInput')
export class UserFilterInputDto {
  @Field(() => String, { nullable: true })
  emailContains?: string;

  @Field(() => String, { nullable: true })
  userNameContains?: string;

  @Field(() => Role, { nullable: true })
  role?: Role;
}

@InputType('UserListArgs')
export class UserListArgsDto {
  @Field(() => Int, { nullable: true })
  skip?: number;

  @Field(() => Int, { nullable: true })
  take?: number;

  @Field(() => UserFilterInputDto, { nullable: true })
  filter?: UserFilterInputDto;

  @Field(() => [UserOrderByInputDto], { nullable: true })
  orderBy?: UserOrderByInputDto[];
}
