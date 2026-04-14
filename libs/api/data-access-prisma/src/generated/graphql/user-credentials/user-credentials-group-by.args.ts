import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { UserCredentialsWhereInput } from './user-credentials-where.input';
import { Type } from 'class-transformer';
import { UserCredentialsOrderByWithAggregationInput } from './user-credentials-order-by-with-aggregation.input';
import { UserCredentialsScalarFieldEnum } from './user-credentials-scalar-field.enum';
import { UserCredentialsScalarWhereWithAggregatesInput } from './user-credentials-scalar-where-with-aggregates.input';
import { Int } from '@nestjs/graphql';
import { UserCredentialsCountAggregateInput } from './user-credentials-count-aggregate.input';
import { UserCredentialsMinAggregateInput } from './user-credentials-min-aggregate.input';
import { UserCredentialsMaxAggregateInput } from './user-credentials-max-aggregate.input';

@ArgsType()
export class UserCredentialsGroupByArgs {

    @Field(() => UserCredentialsWhereInput, {nullable:true})
    @Type(() => UserCredentialsWhereInput)
    where?: UserCredentialsWhereInput;

    @Field(() => [UserCredentialsOrderByWithAggregationInput], {nullable:true})
    orderBy?: Array<UserCredentialsOrderByWithAggregationInput>;

    @Field(() => [UserCredentialsScalarFieldEnum], {nullable:false})
    by!: Array<`${UserCredentialsScalarFieldEnum}`>;

    @Field(() => UserCredentialsScalarWhereWithAggregatesInput, {nullable:true})
    having?: UserCredentialsScalarWhereWithAggregatesInput;

    @Field(() => Int, {nullable:true})
    take?: number;

    @Field(() => Int, {nullable:true})
    skip?: number;

    @Field(() => UserCredentialsCountAggregateInput, {nullable:true})
    _count?: UserCredentialsCountAggregateInput;

    @Field(() => UserCredentialsMinAggregateInput, {nullable:true})
    _min?: UserCredentialsMinAggregateInput;

    @Field(() => UserCredentialsMaxAggregateInput, {nullable:true})
    _max?: UserCredentialsMaxAggregateInput;
}
