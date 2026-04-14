import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { SortOrder } from '../prisma/sort-order.enum';
import { AnswerCountOrderByAggregateInput } from './answer-count-order-by-aggregate.input';
import { AnswerMaxOrderByAggregateInput } from './answer-max-order-by-aggregate.input';
import { AnswerMinOrderByAggregateInput } from './answer-min-order-by-aggregate.input';

@InputType()
export class AnswerOrderByWithAggregationInput {

    @Field(() => SortOrder, {nullable:true})
    id?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    text?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    questionId?: `${SortOrder}`;

    @Field(() => SortOrder, {nullable:true})
    isCorrect?: `${SortOrder}`;

    @Field(() => AnswerCountOrderByAggregateInput, {nullable:true})
    _count?: AnswerCountOrderByAggregateInput;

    @Field(() => AnswerMaxOrderByAggregateInput, {nullable:true})
    _max?: AnswerMaxOrderByAggregateInput;

    @Field(() => AnswerMinOrderByAggregateInput, {nullable:true})
    _min?: AnswerMinOrderByAggregateInput;
}
