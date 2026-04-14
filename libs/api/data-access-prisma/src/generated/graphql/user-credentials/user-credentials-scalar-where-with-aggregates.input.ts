import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringWithAggregatesFilter } from '../prisma/string-with-aggregates-filter.input';

@InputType()
export class UserCredentialsScalarWhereWithAggregatesInput {

    @Field(() => [UserCredentialsScalarWhereWithAggregatesInput], {nullable:true})
    AND?: Array<UserCredentialsScalarWhereWithAggregatesInput>;

    @Field(() => [UserCredentialsScalarWhereWithAggregatesInput], {nullable:true})
    OR?: Array<UserCredentialsScalarWhereWithAggregatesInput>;

    @Field(() => [UserCredentialsScalarWhereWithAggregatesInput], {nullable:true})
    NOT?: Array<UserCredentialsScalarWhereWithAggregatesInput>;

    @Field(() => StringWithAggregatesFilter, {nullable:true})
    userId?: StringWithAggregatesFilter;

    @Field(() => StringWithAggregatesFilter, {nullable:true})
    passwordHash?: StringWithAggregatesFilter;
}
