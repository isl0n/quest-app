import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { SortOrder } from '../prisma/sort-order.enum';
import { SortOrderInput } from '../prisma/sort-order.input';
import { QuestResultArchiveCountOrderByAggregateInput } from './quest-result-archive-count-order-by-aggregate.input';
import { QuestResultArchiveAvgOrderByAggregateInput } from './quest-result-archive-avg-order-by-aggregate.input';
import { QuestResultArchiveMaxOrderByAggregateInput } from './quest-result-archive-max-order-by-aggregate.input';
import { QuestResultArchiveMinOrderByAggregateInput } from './quest-result-archive-min-order-by-aggregate.input';
import { QuestResultArchiveSumOrderByAggregateInput } from './quest-result-archive-sum-order-by-aggregate.input';

@InputType()
export class QuestResultArchiveOrderByWithAggregationInput {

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

    @Field(() => QuestResultArchiveCountOrderByAggregateInput, {nullable:true})
    _count?: QuestResultArchiveCountOrderByAggregateInput;

    @Field(() => QuestResultArchiveAvgOrderByAggregateInput, {nullable:true})
    _avg?: QuestResultArchiveAvgOrderByAggregateInput;

    @Field(() => QuestResultArchiveMaxOrderByAggregateInput, {nullable:true})
    _max?: QuestResultArchiveMaxOrderByAggregateInput;

    @Field(() => QuestResultArchiveMinOrderByAggregateInput, {nullable:true})
    _min?: QuestResultArchiveMinOrderByAggregateInput;

    @Field(() => QuestResultArchiveSumOrderByAggregateInput, {nullable:true})
    _sum?: QuestResultArchiveSumOrderByAggregateInput;
}
