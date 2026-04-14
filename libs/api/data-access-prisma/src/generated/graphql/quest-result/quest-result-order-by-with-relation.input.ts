import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { SortOrder } from '../prisma/sort-order.enum';
import { UserOrderByWithRelationInput } from '../user/user-order-by-with-relation.input';
import { QuestOrderByWithRelationInput } from '../quest/quest-order-by-with-relation.input';

@InputType()
export class QuestResultOrderByWithRelationInput {

    @Field(() => SortOrder, {nullable:true})
    id?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    userId?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    questId?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    score?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    completedAt?: `${SortOrder}`;

    @Field(() => UserOrderByWithRelationInput, {nullable:true})
    user?: UserOrderByWithRelationInput;

    @Field(() => QuestOrderByWithRelationInput, {nullable:true})
    quest?: QuestOrderByWithRelationInput;
}
