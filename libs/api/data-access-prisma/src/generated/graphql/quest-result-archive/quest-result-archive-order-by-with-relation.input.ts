import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { SortOrder } from '../prisma/sort-order.enum';
import { SortOrderInput } from '../prisma/sort-order.input';
import { UserOrderByWithRelationInput } from '../user/user-order-by-with-relation.input';
import { QuestOrderByWithRelationInput } from '../quest/quest-order-by-with-relation.input';

@InputType()
export class QuestResultArchiveOrderByWithRelationInput {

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

    @Field(() => SortOrder, {nullable:true})
    archivedAt?: `${SortOrder}`;

    @Field(() => SortOrderInput, {nullable:true})
    archivedById?: SortOrderInput;

    @Field(() => SortOrderInput, {nullable:true})
    reason?: SortOrderInput;

    @Field(() => UserOrderByWithRelationInput, {nullable:true})
    user?: UserOrderByWithRelationInput;

    @Field(() => QuestOrderByWithRelationInput, {nullable:true})
    quest?: QuestOrderByWithRelationInput;

    @Field(() => UserOrderByWithRelationInput, {nullable:true})
    archivedBy?: UserOrderByWithRelationInput;
}
