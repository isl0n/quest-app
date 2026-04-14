import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { SortOrder } from '../prisma/sort-order.enum';

@InputType()
export class QuestResultArchiveCountOrderByAggregateInput {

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

    @Field(() => SortOrder, {nullable:true})
    archivedById?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    reason?: `${SortOrder}`;
}
