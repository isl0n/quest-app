import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { SortOrder } from '../prisma/sort-order.enum';
import { UserOrderByWithRelationInput } from '../user/user-order-by-with-relation.input';
import { QuestionOrderByRelationAggregateInput } from '../question/question-order-by-relation-aggregate.input';
import { QuestResultOrderByRelationAggregateInput } from '../quest-result/quest-result-order-by-relation-aggregate.input';
import { QuestResultArchiveOrderByRelationAggregateInput } from '../quest-result-archive/quest-result-archive-order-by-relation-aggregate.input';

@InputType()
export class QuestOrderByWithRelationInput {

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

    @Field(() => UserOrderByWithRelationInput, {nullable:true})
    author?: UserOrderByWithRelationInput;

    @Field(() => QuestionOrderByRelationAggregateInput, {nullable:true})
    questions?: QuestionOrderByRelationAggregateInput;

    @Field(() => QuestResultOrderByRelationAggregateInput, {nullable:true})
    results?: QuestResultOrderByRelationAggregateInput;

    @Field(() => QuestResultArchiveOrderByRelationAggregateInput, {nullable:true})
    resultArchive?: QuestResultArchiveOrderByRelationAggregateInput;
}
