import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { UserCredentialsWhereInput } from './user-credentials-where.input';
import { Type } from 'class-transformer';
import { UserCredentialsOrderByWithRelationInput } from './user-credentials-order-by-with-relation.input';
import { Prisma } from '../../prisma/client';
import { UserCredentialsWhereUniqueInput } from './user-credentials-where-unique.input';
import { Int } from '@nestjs/graphql';
import { UserCredentialsCountAggregateInput } from './user-credentials-count-aggregate.input';
import { UserCredentialsMinAggregateInput } from './user-credentials-min-aggregate.input';
import { UserCredentialsMaxAggregateInput } from './user-credentials-max-aggregate.input';

@ArgsType()
export class UserCredentialsAggregateArgs {

    @Field(() => UserCredentialsWhereInput, {nullable:true})
    @Type(() => UserCredentialsWhereInput)
    where?: UserCredentialsWhereInput;

    @Field(() => [UserCredentialsOrderByWithRelationInput], {nullable:true})
    orderBy?: Array<UserCredentialsOrderByWithRelationInput>;

    @Field(() => UserCredentialsWhereUniqueInput, {nullable:true})
    cursor?: Prisma.AtLeast<UserCredentialsWhereUniqueInput, 'userId'>;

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
