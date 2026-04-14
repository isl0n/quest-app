import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCredentialsWhereInput } from './user-credentials-where.input';
import { StringFilter } from '../prisma/string-filter.input';
import { UserScalarRelationFilter } from '../user/user-scalar-relation-filter.input';

@InputType()
export class UserCredentialsWhereUniqueInput {

    @Field(() => String, {nullable:true})
    userId?: string;

    @Field(() => [UserCredentialsWhereInput], {nullable:true})
    AND?: Array<UserCredentialsWhereInput>;

    @Field(() => [UserCredentialsWhereInput], {nullable:true})
    OR?: Array<UserCredentialsWhereInput>;

    @Field(() => [UserCredentialsWhereInput], {nullable:true})
    NOT?: Array<UserCredentialsWhereInput>;

    @Field(() => StringFilter, {nullable:true})
    passwordHash?: StringFilter;

    @Field(() => UserScalarRelationFilter, {nullable:true})
    user?: UserScalarRelationFilter;
}
