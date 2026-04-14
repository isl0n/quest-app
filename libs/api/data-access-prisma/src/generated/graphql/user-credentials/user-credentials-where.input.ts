import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFilter } from '../prisma/string-filter.input';
import { UserScalarRelationFilter } from '../user/user-scalar-relation-filter.input';

@InputType()
export class UserCredentialsWhereInput {

    @Field(() => [UserCredentialsWhereInput], {nullable:true})
    AND?: Array<UserCredentialsWhereInput>;

    @Field(() => [UserCredentialsWhereInput], {nullable:true})
    OR?: Array<UserCredentialsWhereInput>;

    @Field(() => [UserCredentialsWhereInput], {nullable:true})
    NOT?: Array<UserCredentialsWhereInput>;

    @Field(() => StringFilter, {nullable:true})
    userId?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    passwordHash?: StringFilter;

    @Field(() => UserScalarRelationFilter, {nullable:true})
    user?: UserScalarRelationFilter;
}
