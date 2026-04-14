import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { SortOrder } from '../prisma/sort-order.enum';
import { QuestResultCountOrderByAggregateInput } from './quest-result-count-order-by-aggregate.input';
import { QuestResultAvgOrderByAggregateInput } from './quest-result-avg-order-by-aggregate.input';
import { QuestResultMaxOrderByAggregateInput } from './quest-result-max-order-by-aggregate.input';
import { QuestResultMinOrderByAggregateInput } from './quest-result-min-order-by-aggregate.input';
import { QuestResultSumOrderByAggregateInput } from './quest-result-sum-order-by-aggregate.input';

@InputType()
export class QuestResultOrderByWithAggregationInput {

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

    @Field(() => QuestResultCountOrderByAggregateInput, {nullable:true})
    _count?: QuestResultCountOrderByAggregateInput;

    @Field(() => QuestResultAvgOrderByAggregateInput, {nullable:true})
    _avg?: QuestResultAvgOrderByAggregateInput;

    @Field(() => QuestResultMaxOrderByAggregateInput, {nullable:true})
    _max?: QuestResultMaxOrderByAggregateInput;

    @Field(() => QuestResultMinOrderByAggregateInput, {nullable:true})
    _min?: QuestResultMinOrderByAggregateInput;

    @Field(() => QuestResultSumOrderByAggregateInput, {nullable:true})
    _sum?: QuestResultSumOrderByAggregateInput;
}
