import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { SortOrder } from '../prisma/sort-order.enum';
import { UserCredentialsOrderByWithRelationInput } from '../user-credentials/user-credentials-order-by-with-relation.input';
import { QuestOrderByRelationAggregateInput } from '../quest/quest-order-by-relation-aggregate.input';
import { QuestResultOrderByRelationAggregateInput } from '../quest-result/quest-result-order-by-relation-aggregate.input';
import { QuestResultArchiveOrderByRelationAggregateInput } from '../quest-result-archive/quest-result-archive-order-by-relation-aggregate.input';

@InputType()
export class UserOrderByWithRelationInput {

    @Field(() => SortOrder, {nullable:true})
    id?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    email?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    userName?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    role?: `${SortOrder}`;

    @Field(() => UserCredentialsOrderByWithRelationInput, {nullable:true})
    credentials?: UserCredentialsOrderByWithRelationInput;

    @Field(() => QuestOrderByRelationAggregateInput, {nullable:true})
    authoredQuests?: QuestOrderByRelationAggregateInput;

    @Field(() => QuestResultOrderByRelationAggregateInput, {nullable:true})
    results?: QuestResultOrderByRelationAggregateInput;

    @Field(() => QuestResultArchiveOrderByRelationAggregateInput, {nullable:true})
    resultArchive?: QuestResultArchiveOrderByRelationAggregateInput;

    @Field(() => QuestResultArchiveOrderByRelationAggregateInput, {nullable:true})
    archivedResults?: QuestResultArchiveOrderByRelationAggregateInput;
}
