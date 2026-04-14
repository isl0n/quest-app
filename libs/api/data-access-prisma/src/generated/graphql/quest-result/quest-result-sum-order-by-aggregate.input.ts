import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { SortOrder } from '../prisma/sort-order.enum';

@InputType()
export class QuestResultSumOrderByAggregateInput {

    @Field(() => SortOrder, {nullable:true})
    score?: `${SortOrder}`;
}
