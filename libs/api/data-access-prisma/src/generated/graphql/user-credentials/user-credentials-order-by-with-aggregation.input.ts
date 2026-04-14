import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { SortOrder } from '../prisma/sort-order.enum';
import { UserCredentialsCountOrderByAggregateInput } from './user-credentials-count-order-by-aggregate.input';
import { UserCredentialsMaxOrderByAggregateInput } from './user-credentials-max-order-by-aggregate.input';
import { UserCredentialsMinOrderByAggregateInput } from './user-credentials-min-order-by-aggregate.input';

@InputType()
export class UserCredentialsOrderByWithAggregationInput {

    @Field(() => SortOrder, {nullable:true})
    userId?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    passwordHash?: `${SortOrder}`;

    @Field(() => UserCredentialsCountOrderByAggregateInput, {nullable:true})
    _count?: UserCredentialsCountOrderByAggregateInput;

    @Field(() => UserCredentialsMaxOrderByAggregateInput, {nullable:true})
    _max?: UserCredentialsMaxOrderByAggregateInput;

    @Field(() => UserCredentialsMinOrderByAggregateInput, {nullable:true})
    _min?: UserCredentialsMinOrderByAggregateInput;
}
