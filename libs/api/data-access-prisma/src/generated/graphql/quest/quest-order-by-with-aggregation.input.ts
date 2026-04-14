import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { SortOrder } from '../prisma/sort-order.enum';
import { QuestCountOrderByAggregateInput } from './quest-count-order-by-aggregate.input';
import { QuestMaxOrderByAggregateInput } from './quest-max-order-by-aggregate.input';
import { QuestMinOrderByAggregateInput } from './quest-min-order-by-aggregate.input';

@InputType()
export class QuestOrderByWithAggregationInput {

    @Field(() => SortOrder, {nullable:true})
    id?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    title?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    description?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    authorId?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    createdAt?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    isDraft?: `${SortOrder}`;

    @Field(() => QuestCountOrderByAggregateInput, {nullable:true})
    _count?: QuestCountOrderByAggregateInput;

    @Field(() => QuestMaxOrderByAggregateInput, {nullable:true})
    _max?: QuestMaxOrderByAggregateInput;

    @Field(() => QuestMinOrderByAggregateInput, {nullable:true})
    _min?: QuestMinOrderByAggregateInput;
}
