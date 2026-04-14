import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { AnswerUpdateManyMutationInput } from './answer-update-many-mutation.input';
import { Type } from 'class-transformer';
import { AnswerWhereInput } from './answer-where.input';
import { Int } from '@nestjs/graphql';

@ArgsType()
export class UpdateManyAnswerArgs {

    @Field(() => AnswerUpdateManyMutationInput, {nullable:false})
    @Type(() => AnswerUpdateManyMutationInput)
    data!: AnswerUpdateManyMutationInput;

    @Field(() => AnswerWhereInput, {nullable:true})
    @Type(() => AnswerWhereInput)
    where?: AnswerWhereInput;

    @Field(() => Int, {nullable:true})
    limit?: number;
}
